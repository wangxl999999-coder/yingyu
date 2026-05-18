const app = getApp()
const util = require('../../utils/util.js')
const vocabulary = require('../../data/vocabulary.js')

Page({
  data: {
    currentDate: '',
    totalStudied: 0,
    totalMastered: 0,
    streakDays: 0,
    studyDays: 0,
    todayNewWords: 0,
    todayReviewWords: 0,
    todayMastered: 0,
    studyTimeText: '0分钟',
    currentVocabularyName: '',
    progressPercent: 0,
    masteredCount: 0,
    totalWordsCount: 0,
    levelDistribution: [],
    achievements: []
  },

  onLoad: function () {
    this.setCurrentDate()
    this.loadData()
  },

  onShow: function () {
    this.loadData()
  },

  setCurrentDate: function () {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const weekday = weekdays[now.getDay()]
    this.setData({
      currentDate: `${year}年${month}月${day}日 ${weekday}`
    })
  },

  loadData: function () {
    const userStats = util.getUserStats()
    const todayStudy = util.getTodayProgress()
    const currentVocabulary = util.getCurrentVocabulary()
    const vocabularyList = vocabulary.getVocabularyList()
    const currentVocabInfo = vocabularyList.find(v => v.id === currentVocabulary)
    const words = util.getVocabularyWords(currentVocabulary)

    const masteredCount = words.filter(w => w.level >= 8).length
    const totalWordsCount = words.length
    const progressPercent = totalWordsCount > 0 
      ? Math.round(masteredCount / totalWordsCount * 100) 
      : 0

    const levelDistribution = this.calculateLevelDistribution(words)
    const achievements = this.calculateAchievements(userStats)

    const studyTimeText = util.formatStudyTime(todayStudy.studyTime || 0)

    this.setData({
      totalStudied: userStats.totalStudied || 0,
      totalMastered: userStats.totalMastered || 0,
      streakDays: userStats.streakDays || 0,
      studyDays: userStats.studyDays || 0,
      todayNewWords: todayStudy.newWords || 0,
      todayReviewWords: todayStudy.reviewWords || 0,
      todayMastered: todayStudy.masteredWords || 0,
      studyTimeText,
      currentVocabularyName: currentVocabInfo ? currentVocabInfo.name : '四级词汇',
      progressPercent,
      masteredCount,
      totalWordsCount,
      levelDistribution,
      achievements
    })
  },

  calculateLevelDistribution: function (words) {
    const distribution = [
      { level: 0, count: 0, label: '新单词', color: '#E8E8E8' },
      { level: 1, count: 0, label: '10分', color: '#4A90E2' },
      { level: 2, count: 0, label: '1天', color: '#52C41A' },
      { level: 3, count: 0, label: '2天', color: '#7B68EE' },
      { level: 4, count: 0, label: '4天', color: '#FAAD14' },
      { level: 5, count: 0, label: '7天', color: '#FF7A45' },
      { level: 6, count: 0, label: '15天', color: '#F759AB' },
      { level: 7, count: 0, label: '30天', color: '#13C2C2' },
      { level: 8, count: 0, label: '已掌握', color: '#52C41A' }
    ]

    words.forEach(word => {
      const level = Math.min(word.level || 0, 8)
      distribution[level].count++
    })

    const maxCount = Math.max(...distribution.map(d => d.count), 1)
    
    return distribution.map(d => ({
      ...d,
      percent: Math.round((d.count / maxCount) * 100)
    }))
  },

  calculateAchievements: function (userStats) {
    const achievements = [
      { id: 1, name: '初次学习', icon: '🌟', unlocked: userStats.totalStudied > 0 },
      { id: 2, name: '坚持不懈', icon: '🔥', unlocked: userStats.streakDays >= 3 },
      { id: 3, name: '学习达人', icon: '📚', unlocked: userStats.totalStudied >= 100 },
      { id: 4, name: '单词大师', icon: '🏆', unlocked: userStats.totalMastered >= 50 },
      { id: 5, name: '一周坚持', icon: '💪', unlocked: userStats.streakDays >= 7 },
      { id: 6, name: '学霸', icon: '🎓', unlocked: userStats.totalMastered >= 200 },
      { id: 7, name: '月学者', icon: '🌙', unlocked: userStats.studyDays >= 30 },
      { id: 8, name: '传奇', icon: '👑', unlocked: userStats.totalMastered >= 1000 }
    ]

    return achievements
  }
})
