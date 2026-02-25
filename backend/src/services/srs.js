/**
 * SuperMemo-2 Algorithm Implementation
 * Алгоритм интервальных повторений
 */

/**
 * Расчёт параметров SRS после ответа пользователя
 * @param {Object} params - текущие параметры
 * @param {number} params.easeFactor - текущий коэффициент лёгкости (2.0-2.5)
 * @param {number} params.interval - текущий интервал в днях
 * @param {number} params.repetitionsCount - количество успешных повторений подряд
 * @param {number} quality - качество ответа (0-5)
 *   0-2: не знаю (Hard)
 *   3: сомневаюсь (Medium)
 *   4-5: знаю легко (Easy)
 * @returns {Object} новые параметры SRS
 */
export const calculateSRS = ({ easeFactor, interval, repetitionsCount }, quality) => {
  // Ограничиваем качество от 0 до 5
  const q = Math.max(0, Math.min(5, quality));
  
  // Обновляем коэффициент лёгкости
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  let newEaseFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  newEaseFactor = Math.max(1.3, newEaseFactor); // Минимальный EF = 1.3
  
  let newInterval;
  let newRepetitionsCount;
  
  if (q < 3) {
    // Неправильный ответ - сбрасываем повторения
    newRepetitionsCount = 0;
    newInterval = 1; // Показывем завтра снова
  } else {
    // Правильный ответ
    newRepetitionsCount = repetitionsCount + 1;
    
    if (newRepetitionsCount === 1) {
      newInterval = 1; // 1 день
    } else if (newRepetitionsCount === 2) {
      newInterval = 6; // 6 дней (оригинально было 3, но для лучшего запоминания увеличим)
    } else {
      // interval' = interval * EF
      newInterval = Math.round(interval * newEaseFactor);
      newInterval = Math.max(newInterval, 1); // Минимум 1 день
    }
  }
  
  return {
    easeFactor: Math.round(newEaseFactor * 100) / 100,
    interval: newInterval,
    repetitionsCount: newRepetitionsCount,
    nextReviewDate: new Date(Date.now() + newInterval * 24 * 60 * 60 * 1000)
  };
};

/**
 * Определение качества ответа из оценки пользователя
 * @param {string} rating - 'easy', 'medium', 'hard'
 * @returns {number} качество (0-5)
 */
export const ratingToQuality = (rating) => {
  switch (rating.toLowerCase()) {
    case 'easy':
      return 5;
    case 'medium':
      return 3;
    case 'hard':
      return 1;
    default:
      return 3;
  }
};

/**
 * Расчёт следующего интервала без изменения параметров
 * @param {number} interval - текущий интервал
 * @param {number} easeFactor - коэффициент лёгкости
 * @returns {number} следующий интервал
 */
export const calculateNextInterval = (interval, easeFactor) => {
  return Math.round(interval * easeFactor);
};

/**
 * Получение слов для повторения на сегодня
 * @param {Array} repetitions - массив повторений из БД
 * @returns {Array} слова для повторения
 */
export const getDueRepetitions = (repetitions) => {
  const now = new Date();
  return repetitions.filter(rep => {
    const nextReview = new Date(rep.next_review_date);
    return nextReview <= now;
  });
};

/**
 * Расчёт статистики SRS для пользователя
 * @param {Array} repetitions - все повторения пользователя
 * @returns {Object} статистика
 */
export const calculateSRSStats = (repetitions) => {
  const now = new Date();
  
  const stats = {
    total: repetitions.length,
    due: 0,
    learned: 0,
    learning: 0,
    new: 0,
    forecast: []
  };
  
  repetitions.forEach(rep => {
    const nextReview = new Date(rep.next_review_date);
    
    if (nextReview <= now) {
      stats.due++;
    }
    
    if (rep.repetitions_count >= 5) {
      stats.learned++;
    } else if (rep.repetitions_count > 0) {
      stats.learning++;
    } else {
      stats.new++;
    }
  });
  
  // Прогноз на следующие 7 дней
  for (let i = 0; i < 7; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() + i);
    date.setHours(0, 0, 0, 0);
    
    const dueCount = repetitions.filter(rep => {
      const reviewDate = new Date(rep.next_review_date);
      reviewDate.setHours(0, 0, 0, 0);
      return reviewDate.getTime() === date.getTime();
    }).length;
    
    stats.forecast.push({
      date: date.toISOString().split('T')[0],
      count: dueCount
    });
  }
  
  return stats;
};

export default {
  calculateSRS,
  ratingToQuality,
  calculateNextInterval,
  getDueRepetitions,
  calculateSRSStats
};
