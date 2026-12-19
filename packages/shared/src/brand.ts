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
    primary: '#542B52', // Royal Plum
    primaryDark: '#351833',
    gold: '#C49A52', // Champagne Gold
    goldLight: '#E5CE9E',
    ivory: '#FAF7F2', // Warm Ivory
    champagne: '#EADDE8', // Soft Mauve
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
