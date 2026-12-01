import { useState } from 'react'
import { type ConjugationQuestion, buildDrill } from './lib/conjugation'
import { type Word, persons, sentences, topics, verbs, words, wordsById } from './lib/content'
import { practiceWordIds, recordSkill, wordStrength, weakWordIds } from './lib/adaptive'
import { buildLesson, buildReview } from './lib/exercises'
import { addXp, dueWordIds, learnWords, recordPractice, reviewWord, xpToday } from './lib/progress'
import { isDue } from './lib/srs'
import { type Session as SessionState, XP_LESSON_BONUS, XP_REVIEW_BONUS } from './lib/session'
import { lessonWords } from './lib/path'
import { speechSupported } from './lib/speech'
import { recognitionSupported } from './lib/recognition'
import { type Conversation, XP_CONVERSATION_BONUS, XP_PER_TURN } from './lib/conversation'
import { Chat } from './screens/Chat'
import { Conjugation } from './screens/Conjugation'
import { ConjugationDone } from './screens/ConjugationDone'
import { Home } from './screens/Home'
import { LessonDone } from './screens/LessonDone'
import { Session } from './screens/Session'
import { Settings } from './screens/Settings'
import { StoryScreen } from './screens/StoryScreen'
import { type Story, recordStory, storyXp } from './lib/story'
import { today, useAppState } from './useAppState'
import { useCloudSync } from './useCloudSync'

const LESSON_SIZE = 6
const DRILL_SIZE = 10

type Mode = 'lesson' | 'review' | 'practice' | 'chat' | 'story'

type Screen =
  | { name: 'home' }
  | { name: 'session'; mode: Mode; words: Word[]; extra: Word[]; key: number }
  | { name: 'done'; mode: Mode; xp: number; accuracy: number; missed: string[] }
  | { name: 'conjugation'; questions: ConjugationQuestion[] }
  | { name: 'conjugationDone'; correct: number; total: number }
  | { name: 'settings' }
  | { name: 'chat'; conversation: Conversation; key: number }
  | { name: 'story'; story: Story; key: number }

export default function App() {
  const [state, update] = useAppState()
  const cloud = useCloudSync(state, update)
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const goHome = () => setScreen({ name: 'home' })
  const startDrill = () => setScreen({ name: 'conjugation', questions: buildDrill(verbs, persons, DRILL_SIZE) })
  const { voiceURI, soundOn, dailyGoalXp, typingOn } = state.settings

  const finishSession = (mode: Mode, sessionWords: Word[], extra: Word[], s: SessionState) => {
    const day = today()
    const xp = s.xp + (mode === 'lesson' ? XP_LESSON_BONUS : XP_REVIEW_BONUS)
    update((st) => {
      let next = mode === 'lesson' ? learnWords(st, sessionWords.map((w) => w.id), day) : st
      // Words this session is about: new words (lesson) or due words (review).
      if (mode !== 'practice') {
        for (const w of sessionWords) {
          const mistakes = s.mistakes[w.id] ?? 0
          const grade = mistakes === 0 ? 'good' : mode === 'lesson' ? 'hard' : 'again'
          next = reviewWord(next, w.id, grade, day)
        }
      }
      // Extra practice words keep their schedule unless they were missed (or were due anyway).
      const practiced = mode === 'practice' ? sessionWords : extra
      for (const w of practiced) {
        const card = next.cards[w.id]
        if (!card) continue
        if (s.mistakes[w.id]) next = reviewWord(next, w.id, 'again', day)
        else if (isDue(card, day)) next = reviewWord(next, w.id, 'good', day)
      }
      let skillStats = next.skillStats
      for (const r of s.skillResults) skillStats = recordSkill(skillStats, r.skill, r.correct)
      return addXp({ ...next, skillStats }, day, xp)
    })
    setScreen({
      name: 'done',
      mode,
      xp,
      accuracy: s.gradedCount ? s.firstTryCorrect / s.gradedCount : 1,
      missed: [...sessionWords, ...extra].filter((w) => s.mistakes[w.id]).map((w) => w.id),
    })
  }

  switch (screen.name) {
    case 'session': {
      const opts = {
        audio: speechSupported(),
        sentences,
        typing: typingOn,
        speaking: state.settings.speakingOn && recognitionSupported(),
        skillStats: state.skillStats,
        strengthOf: (id: string) => (state.cards[id] ? wordStrength(state.cards[id]) : undefined),
      }
      return (
        <Session
          key={screen.key}
          exercises={
            screen.mode === 'lesson'
              ? buildLesson(screen.words, words, opts, screen.extra)
              : buildReview(screen.words, words, opts)
          }
          voiceURI={voiceURI}
          soundOn={soundOn}
          onExit={goHome}
          onFinish={(s) => finishSession(screen.mode, screen.words, screen.extra, s)}
        />
      )
    }
    case 'done':
      return (
        <LessonDone
          title={{ lesson: 'סיימת את השיעור!', review: 'סיימת את החזרה!', practice: 'סיימת את התרגול האישי!', chat: 'סיימת את השיחה!', story: 'סיימת את הסיפור!' }[screen.mode]}
          xp={screen.xp}
          accuracy={screen.accuracy}
          missed={screen.missed}
          goalXp={dailyGoalXp}
          xpToday={xpToday(state, today())}
          onHome={goHome}
        />
      )
    case 'chat':
      return (
        <Chat
          key={screen.key}
          conversation={screen.conversation}
          voiceURI={voiceURI}
          soundOn={soundOn}
          onExit={goHome}
          onFinish={({ xp, mistakes, turns }) => {
            const day = today()
            const id = screen.conversation.id
            const firstTry = Math.max(0, (xp - XP_CONVERSATION_BONUS) / XP_PER_TURN)
            update((st) => {
              const prev = st.conversations[id]
              let skillStats = st.skillStats
              for (let i = 0; i < turns; i++) skillStats = recordSkill(skillStats, 'conversation', i < firstTry)
              const conversations = {
                ...st.conversations,
                [id]: {
                  completed: (prev?.completed ?? 0) + 1,
                  bestMistakes: Math.min(prev?.bestMistakes ?? Infinity, mistakes),
                },
              }
              return addXp({ ...st, skillStats, conversations }, day, xp)
            })
            setScreen({ name: 'done', mode: 'chat', xp, accuracy: turns ? firstTry / turns : 1, missed: [] })
          }}
        />
      )
    case 'story':
      return (
        <StoryScreen
          key={screen.key}
          story={screen.story}
          voiceURI={voiceURI}
          soundOn={soundOn}
          onExit={goHome}
          onFinish={(correct) => {
            const day = today()
            const { story } = screen
            const xp = storyXp(story, correct)
            update((st) => {
              let skillStats = st.skillStats
              story.questions.forEach((_, i) => {
                skillStats = recordSkill(skillStats, 'listening', i < correct)
              })
              const stories = { ...st.stories, [story.id]: recordStory(st.stories[story.id], correct) }
              return addXp(recordPractice({ ...st, skillStats, stories }, day), day, xp)
            })
            setScreen({ name: 'done', mode: 'story', xp, accuracy: correct / story.questions.length, missed: [] })
          }}
        />
      )
    case 'conjugation':
      return (
        <Conjugation
          questions={screen.questions}
          voiceURI={voiceURI}
          typing={typingOn}
          onExit={goHome}
          onFinish={(correct) => {
            update((s) => addXp(recordPractice(s, today()), today(), correct * 2))
            setScreen({ name: 'conjugationDone', correct, total: screen.questions.length })
          }}
        />
      )
    case 'conjugationDone':
      return <ConjugationDone correct={screen.correct} total={screen.total} onAgain={startDrill} onHome={goHome} />
    case 'settings':
      return (
        <Settings
          voiceURI={voiceURI}
          soundOn={soundOn}
          typingOn={typingOn}
          onChangeTyping={(on) => update((s) => ({ ...s, settings: { ...s.settings, typingOn: on } }))}
          skipBasics={state.settings.skipBasics}
          onChangeSkipBasics={(on) => update((s) => ({ ...s, settings: { ...s.settings, skipBasics: on } }))}
          onChangeVoice={(v) => update((s) => ({ ...s, settings: { ...s.settings, voiceURI: v } }))}
          onChangeSound={(on) => update((s) => ({ ...s, settings: { ...s.settings, soundOn: on } }))}
          onBack={goHome}
          cloud={cloud}
          speakingOn={state.settings.speakingOn}
          onChangeSpeaking={(on) => update((s) => ({ ...s, settings: { ...s.settings, speakingOn: on } }))}
        />
      )
    case 'home': {
      const toWords = (ids: string[]) => ids.flatMap((id) => wordsById.get(id) ?? [])
      const start = (mode: Mode, ids: string[], extraIds: string[] = []) =>
        setScreen({ name: 'session', mode, words: toWords(ids), extra: toWords(extraIds), key: Date.now() })
      return (
        <Home
          state={state}
          today={today()}
          onStartLesson={(topicId) =>
            start(
              'lesson',
              lessonWords(topicId, topics, words, state.cards, LESSON_SIZE, state.settings.skipBasics).map((w) => w.id),
              weakWordIds(state.cards, 3),
            )
          }
          onStartPractice={() => start('practice', practiceWordIds(state.cards, 10, Math.random))}
          onStartChat={(conversation) => setScreen({ name: 'chat', conversation, key: Date.now() })}
          onStartStory={(story) => setScreen({ name: 'story', story, key: Date.now() })}
          onStartReview={() => start('review', dueWordIds(state, today()))}
          onStartConjugation={startDrill}
          onOpenSettings={() => setScreen({ name: 'settings' })}
        />
      )
    }
  }
}
