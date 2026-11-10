/** Keep control glyph and first text line on the same vertical box. */
export const OPTION_CONTROL_PX = 20;

export const optionRowSx = {
  alignItems: 'flex-start',
  display: 'flex',
  m: 0,
  ml: 0,
  mr: 0,
  width: '100%',
  py: 1.25,
  pl: 1.5,
  pr: 1.75,
  borderRadius: 2,
  border: '1px solid',
  columnGap: 1.25,
  // MUI FormControlLabel adds spacing on the control; neutralize it.
  '& > .MuiButtonBase-root': {
    p: 0,
    m: 0,
    mt: 0,
    mr: 0,
    ml: 0,
    width: OPTION_CONTROL_PX,
    height: OPTION_CONTROL_PX,
    flex: `0 0 ${OPTION_CONTROL_PX}px`,
    alignSelf: 'flex-start',
  },
  '& .MuiSvgIcon-root': {
    display: 'block',
    fontSize: OPTION_CONTROL_PX,
  },
  '& .MuiFormControlLabel-label': {
    m: 0,
    ml: 0,
    flex: '1 1 auto',
    minWidth: 0,
    pt: 0,
    // Match control height so the first line shares the same vertical box.
    lineHeight: `${OPTION_CONTROL_PX}px`,
  },
} as const;

export const optionLabelTextSx = {
  display: 'block',
  fontSize: '0.875rem',
  lineHeight: `${OPTION_CONTROL_PX}px`,
  whiteSpace: 'normal',
  overflowWrap: 'anywhere',
  wordBreak: 'break-word',
} as const;
