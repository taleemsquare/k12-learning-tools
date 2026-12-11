/**
 * @taleemsquare/english-tools
 *
 * Original reading passages with comprehension questions, phonics, vocabulary,
 * grammar and spelling practice for K-12 English, with American and British
 * spelling. Practice only: these tools do not diagnose dyslexia or any other
 * learning difference.
 */
export {
  ENGLISH_ACTIVITIES,
  type EnglishActivity,
  type EnglishQuestionOptions,
  type EnglishSkill,
  generateEnglishQuestion,
  generateEnglishSet,
  getEnglishActivity,
  misspell,
  passageQuestions,
  passageText,
} from "./activities.js";
export { type EnglishVariant, isAcceptedSpelling, localizeSpelling } from "./localize.js";
export {
  getPassage,
  PASSAGES,
  type Passage,
  type PassageQuestion,
  passagesForGrade,
  type QuestionSkill,
  wordCount,
} from "./passages.js";
export {
  ANTONYMS,
  BLEND_WORDS,
  CVC_WORDS,
  DIGRAPH_WORDS,
  GRAMMAR_ITEMS,
  MAGIC_E_PAIRS,
  PARTS_OF_SPEECH,
  SPELLING_WORDS,
  SYNONYMS,
  US_UK_SPELLINGS,
} from "./word-data.js";
