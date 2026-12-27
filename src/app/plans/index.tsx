import { Redirect } from 'expo-router';

/** The goals are a tab of the home screen; the links to them (the widget's, and those saved before) lead there. */
export default function Goals() {
  return <Redirect href={{ pathname: '/home', params: { tab: 'goals' } }} />;
}
