const EBBINGHAUS_INTERVALS = [
  { level: 0, interval: 0, name: '新单词' },
  { level: 1, interval: 1, name: '10分钟后' },
  { level: 2, interval: 2, name: '1天后' },
  { level: 3, interval: 3, name: '2天后' },
  { level: 4, interval: 4, name: '4天后' },
  { level: 5, interval: 5, name: '7天后' },
  { level: 6, interval: 6, name: '15天后' },
  { level: 7, interval: 7, name: '30天后' },
  { level: 8, interval: -1, name: '已掌握' }
]

const INTERVAL_MINUTES = {
  1: 10,
  2: 1440,
  3: 2880,
  4: 5760,
  5: 10080,
  6: 21600,
  7: 43200
}

function formatDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatTime(date) {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

function formatStudyTime(seconds) {
  if (seconds < 60) {
    return `${seconds}秒`
  } else if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}分钟`
  } else {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    return `${hours}小时${minutes}分`
  }
}

function getNextReviewTime(level) {
  if (level >= 8 || level <= 0) {
    return level >= 8 ? null : new Date().getTime()
  }
  const minutes = INTERVAL_MINUTES[level] || 0
  return new Date().getTime() + minutes * 60 * 1000
}

function shouldReview(word) {
  if (!word.nextReviewTime) return true
  if (word.level >= 8) return false
  return word.nextReviewTime <= new Date().getTime()
}

function getReviewUrgency(word) {
  if (!word.nextReviewTime || word.level >= 8) return 0
  const now = new Date().getTime()
  const diff = word.nextReviewTime - now
  if (diff < 0) return 3
  if (diff < 3600000) return 2
  if (diff < 86400000) return 1
  return 0
}

function processWordResult(word, quality) {
  const now = new Date().getTime()
  let newLevel = word.level || 0
  let isMastered = false

  if (quality >= 3) {
    newLevel = Math.min(newLevel + 1, 8)
  } else if (quality <= 1) {
    newLevel = Math.max(newLevel - 1, 1)
  }

  if (newLevel >= 8) {
    isMastered = true
  }

  const reviews = word.reviews || []
  reviews.push({
    date: now,
    quality: quality,
    previousLevel: word.level,
    newLevel: newLevel
  })

  return {
    ...word,
    level: newLevel,
    nextReviewTime: isMastered ? null : getNextReviewTime(newLevel),
    reviews: reviews,
    isMastered: isMastered,
    lastReviewTime: now
  }
}

function getWordsForReview(vocabulary, count) {
  const allWords = getVocabularyWords(vocabulary)
  const reviewWords = allWords
    .filter(word => word.level > 0 && shouldReview(word))
    .sort((a, b) => {
      const urgencyA = getReviewUrgency(a)
      const urgencyB = getReviewUrgency(b)
      if (urgencyA !== urgencyB) return urgencyB - urgencyA
      return (a.level || 0) - (b.level || 0)
    })
    .slice(0, count)

  return reviewWords
}

function getNewWords(vocabulary, count) {
  const allWords = getVocabularyWords(vocabulary)
  const newWords = allWords
    .filter(word => !word.level || word.level === 0)
    .sort(() => Math.random() - 0.5)
    .slice(0, count)

  return newWords
}

function getVocabularyWords(vocabulary) {
  const words = wx.getStorageSync(`words_${vocabulary}`) || []
  return words
}

function saveWordProgress(vocabulary, word) {
  const words = getVocabularyWords(vocabulary)
  const index = words.findIndex(w => w.word === word.word)
  if (index !== -1) {
    words[index] = word
  } else {
    words.push(word)
  }
  wx.setStorageSync(`words_${vocabulary}`, words)
}

function getTodayProgress() {
  const todayStudy = wx.getStorageSync('todayStudy') || {
    newWords: 0,
    reviewWords: 0,
    masteredWords: 0,
    studyTime: 0
  }
  return todayStudy
}

function getUserStats() {
  const userStats = wx.getStorageSync('userStats') || {
    totalMastered: 0,
    totalStudied: 0,
    studyDays: 0,
    streakDays: 0,
    lastStudyDate: ''
  }
  return userStats
}

function getStudyPlan() {
  const studyPlan = wx.getStorageSync('studyPlan') || {
    dailyNewWords: 20,
    dailyReviewWords: 50
  }
  return studyPlan
}

function getCurrentVocabulary() {
  return wx.getStorageSync('currentVocabulary') || 'cet4'
}

function getVocabularyInfo(vocabulary) {
  const vocabularies = {
    primary: { name: '小学词汇', count: 800, description: '适合小学生学习的基础词汇' },
    cet4: { name: '四级词汇', count: 4500, description: '大学英语四级核心词汇' },
    cet6: { name: '六级词汇', count: 5500, description: '大学英语六级核心词汇' },
    kaoyan: { name: '考研词汇', count: 5500, description: '研究生入学考试核心词汇' },
    toefl: { name: '托福词汇', count: 8000, description: '托福考试核心词汇' },
    ielts: { name: '雅思词汇', count: 7000, description: '雅思考试核心词汇' }
  }
  return vocabularies[vocabulary] || vocabularies.cet4
}

function shuffleArray(array) {
  const newArray = [...array]
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[newArray[i], newArray[j]] = [newArray[j], newArray[i]]
  }
  return newArray
}

module.exports = {
  formatDate,
  formatTime,
  formatStudyTime,
  EBBINGHAUS_INTERVALS,
  getNextReviewTime,
  shouldReview,
  getReviewUrgency,
  processWordResult,
  getWordsForReview,
  getNewWords,
  getVocabularyWords,
  saveWordProgress,
  getTodayProgress,
  getUserStats,
  getStudyPlan,
  getCurrentVocabulary,
  getVocabularyInfo,
  shuffleArray
}
