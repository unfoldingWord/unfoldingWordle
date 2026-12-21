import { DefinitionSource } from '../../lib/definitions'

// Credits the content licenses require wherever their text is shown.

export type Credit = {
  name: string
  url: string
  license: string
  licenseUrl: string
}

const CC_BY_SA = {
  license: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
}

export const VERSE_CREDIT: Credit = {
  name: 'unfoldingWord® Literal Text (Dec. 2021)',
  url: 'https://www.unfoldingword.org/ult',
  ...CC_BY_SA,
}

export const DEFINITION_CREDITS: Partial<Record<DefinitionSource, Credit>> = {
  tw: {
    name: 'unfoldingWord® Translation Words',
    url: 'https://www.unfoldingword.org/utw',
    ...CC_BY_SA,
  },
  stepbible: {
    name: 'STEP Bible',
    url: 'https://www.STEPBible.org',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
}
