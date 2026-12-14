export const APP_BRAND = {
  name: 'Hamara Utsav',
  shortName: 'Hamara Utsav',
  slug: 'hamara-utsav',
  tagline: 'Every celebration, beautifully connected',
  compactTagline: 'Every celebration, connected',
  fullTitle: 'Hamara Utsav — Every celebration, beautifully connected',
  description:
    'Create elegant digital invitations, manage your guest households, collect RSVPs, and coordinate every celebration in one place.',
  colors: {
    primary: '#5C1124', // Deep Royal Maroon
    primaryDark: '#3A0915',
    gold: '#C69749', // Antique Gold
    goldLight: '#ECCB82',
    ivory: '#FAF5EE', // Warm Ivory
    champagne: '#F3E7D3',
  },
  assets: {
    icon: '/icons/hamara-utsav-icon.svg',
    iconDark: '/icons/hamara-utsav-icon-dark.svg',
    iconLight: '/icons/hamara-utsav-icon-light.svg',
    iconMono: '/icons/hamara-utsav-icon-mono.svg',
  },
  metadata: {
    calendarProdid: '-//Hamara Utsav//Guest Invitation//EN',
    icsFilename: 'hamara-utsav-invitation.ics',
    guestsCsvFilename: 'hamara-utsav-guests.csv',
    rsvpsCsvFilename: 'hamara-utsav-rsvps.csv',
  },
} as const;
