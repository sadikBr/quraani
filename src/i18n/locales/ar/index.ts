import account from './account';
import activity from './activity';
import alarms from './alarms';
import backup from './backup';
import adhkar from './adhkar';
import app from './app';
import common from './common';
import credits from './credits';
import goals from './goals';
import halaqat from './halaqat';
import hearing from './hearing';
import home from './home';
import khatma from './khatma';
import library from './library';
import map from './map';
import memorization from './memorization';
import mutun from './mutun';
import notes from './notes';
import offline from './offline';
import plans from './plans';
import practice from './practice';
import prayers from './prayers';
import duas from './duas';
import fasting from './fasting';
import ramadan from './ramadan';
import reader from './reader';
import recitation from './recitation';
import recurring from './recurring';
import revision from './revision';
import ruqya from './ruqya';
import session from './session';
import settings from './settings';
import share from './share';
import tajweed from './tajweed';
import talqin from './talqin';
import themes from './themes';
import updates from './updates';
import welcome from './welcome';

/**
 * The Arabic catalog is the source of truth: keys, placeholders and plural forms start here.
 * One namespace per area of the app; `common` and `goals` hold text shared across areas.
 */
const messages = { account, activity, adhkar, alarms, app, backup, common, credits, duas, fasting, goals, halaqat, hearing, home, khatma, library, map, memorization, mutun, notes, offline, plans, practice, prayers, ramadan, reader, recitation, recurring, revision, ruqya, session, settings, share, tajweed, talqin, themes, updates, welcome } as const;
export default messages;
