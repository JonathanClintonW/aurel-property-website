export type ViewPreset = 'front' | 'east' | 'west' | 'north' | 'aerial' | 'street' | 'top';

export type SceneCommand =
  | { type: 'rotate'; delta: number }
  | { type: 'zoom'; factor: number }
  | { type: 'reset' }
  | { type: 'view'; preset: ViewPreset }
  | { type: 'focusRoom'; roomId: string }
  | { type: 'skipIntro' };

type Listener = (cmd: SceneCommand) => void;

const listeners = new Set<Listener>();

export const sceneBus = {
  emit(cmd: SceneCommand) {
    for (const l of listeners) l(cmd);
  },
  on(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
