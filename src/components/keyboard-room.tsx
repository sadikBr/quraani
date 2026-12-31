import { KeyboardAvoidingView, type ViewProps } from 'react-native';

/**
 * What holds a page's or a sheet's fields: it leaves the keyboard its room, so that a field written
 * in is never under it, and what scrolls inside goes to that field. The app is drawn edge to edge,
 * where Android no longer shrinks the window for the keyboard: every page with a field needs this
 * (where a window does shrink there is no overlap, and nothing is added). It measures itself from its
 * parent, so it goes right under the page's or the modal's own full-height frame.
 */
export const KeyboardRoom = ({ style, ...props }: ViewProps) => <KeyboardAvoidingView behavior="padding" style={[{ flex: 1 }, style]} {...props} />;
