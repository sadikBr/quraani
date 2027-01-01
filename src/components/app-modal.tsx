import { Modal as NativeModal, type ModalProps } from 'react-native';
import { Shaded } from '@/features/brightness/shade';

/** React Native's Modal, as bright as the app: its window is over the app's shade, so it takes its own. */
export function Modal({ children, ...props }: ModalProps) {
  return <NativeModal {...props}><Shaded>{children}</Shaded></NativeModal>;
}
