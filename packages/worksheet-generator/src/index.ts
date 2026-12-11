/**
 * @taleemsquare/worksheet-generator
 *
 * Printable K-12 math worksheets with answer keys and worked solutions, as
 * self-contained HTML or as PDF. Every worksheet has an ID that recreates it
 * exactly, so a teacher can reprint the same sheet or share it.
 */
export { escapeHtml, type Paper, type RenderOptions, renderWorksheetHtml } from "./render-html.js";
export { renderWorksheetPdf, toWinAnsi } from "./render-pdf.js";
export {
  createWorksheet,
  encodeWorksheetId,
  parseWorksheetId,
  type Worksheet,
  type WorksheetOptions,
  WorksheetOptionsError,
  worksheetFromId,
} from "./worksheet.js";
