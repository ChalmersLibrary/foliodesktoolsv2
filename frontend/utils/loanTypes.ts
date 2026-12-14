// Lånetyper som ska framhävas (fetmarkeras) i listorna
const highlightedLoanTypes = [
  'In-library use only',
  'Interlibrary-in loan',
  'Interlibrary-in loan In-library-use-only',
]

export const isHighlightedLoanType = (loanType?: string) =>
  loanType != null && highlightedLoanTypes.includes(loanType)
