import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import commonEn from './resources/en/common.json';
import commonId from './resources/id/common.json';
import homeEn from './resources/en/home.json';
import homeId from './resources/id/home.json';
import labsEn from './resources/en/labs.json';
import labsId from './resources/id/labs.json';
import challengesEn from './resources/en/challenges.json';
import challengesId from './resources/id/challenges.json';
import tutorialsEn from './resources/en/tutorials.json';
import tutorialsId from './resources/id/tutorials.json';
import leaderboardEn from './resources/en/leaderboard.json';
import leaderboardId from './resources/id/leaderboard.json';
import legalEn from './resources/en/legal.json';
import legalId from './resources/id/legal.json';
import authEn from './resources/en/auth.json';
import authId from './resources/id/auth.json';
import bugsEn from './resources/en/bugs.json';
import bugsId from './resources/id/bugs.json';
import profileEn from './resources/en/profile.json';
import profileId from './resources/id/profile.json';
import aboutEn from './resources/en/about.json';
import aboutId from './resources/id/about.json';
import contactEn from './resources/en/contact.json';
import contactId from './resources/id/contact.json';
import changelogEn from './resources/en/changelog.json';
import changelogId from './resources/id/changelog.json';
import workshopsEn from './resources/en/workshops.json';
import workshopsId from './resources/id/workshops.json';

const resources = {
  en: {
    common: commonEn,
    home: homeEn,
    labs: labsEn,
    challenges: challengesEn,
    tutorials: tutorialsEn,
    leaderboard: leaderboardEn,
    auth: authEn,
    bugs: bugsEn,
    legal: legalEn,
    profile: profileEn,
    about: aboutEn,
    contact: contactEn,
    changelog: changelogEn,
    workshops: workshopsEn,
  },
  id: {
    common: commonId,
    home: homeId,
    labs: labsId,
    challenges: challengesId,
    tutorials: tutorialsId,
    leaderboard: leaderboardId,
    auth: authId,
    bugs: bugsId,
    legal: legalId,
    profile: profileId,
    about: aboutId,
    contact: contactId,
    changelog: changelogId,
    workshops: workshopsId,
  },
};

void i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
  ns: [
    'common',
    'home',
    'labs',
    'challenges',
    'tutorials',
    'leaderboard',
    'auth',
    'bugs',
    'legal',
    'profile',
    'about',
    'contact',
    'changelog',
    'workshops',
  ],
  defaultNS: 'common',
});

export default i18n;
