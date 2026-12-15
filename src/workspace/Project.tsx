import {
  createContext,
  useCallback,
  useContext,
  useState,
  useRef,
  useEffect,
  type ReactNode,
} from 'react';
import type { CheckState } from '../demo/check-status';
import type { LandingCopy } from '../content/schema';
import type { ChapterKey } from '../demo/chapters';
import { receipt, type Mode, type Profile, type AgentId } from '../demo/gallery';
import { defaults, keys, type Gallery, type Decision } from '../demo/plan';
import { sampleDraws, type Trace } from '../rendering/light-forms/draw-trace';
import { galleryFiles, fileOrder } from '../demo/gallery-files';
import { timeline } from '../demo/rhythm';

export type ProjectMessage = {
  id: number;
  text: string;
  target: string;
  reply: string;
  by: AgentId;
  mode: Mode;
  profile: Profile;
  chapter: ChapterKey;
  step: number;
};
type State = {
  plan: Gallery;
  chosen: Partial<Record<Decision, boolean>>;
  revision: number;
  approved: boolean;
  trace?: Trace | null;
  run: number;
};
const initial: State = {
  plan: defaults,
  chosen: {},
  revision: 0,
  approved: false,
  run: 0,
};

type InputState = {
  draft: string;
  setDraft: (value: string) => void;
  command: string;
  setCommand: (value: string) => void;
  mode: Mode;
  setMode: (value: Mode) => void;
  profile: Profile;
  setProfile: (value: Profile) => void;
};
const Inputs = createContext<InputState | null>(null);

function ProjectInputs({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState('');
  const [command, setCommand] = useState('');
  const [mode, setMode] = useState<Mode>('Agent');
  const [profile, setProfile] = useState<Profile>('Auto');
  return (
    <Inputs.Provider
      value={{ draft, setDraft, command, setCommand, mode, setMode, profile, setProfile }}
    >
      {children}
    </Inputs.Provider>
  );
}
export function useProjectInputs() {
  const inputs = useContext(Inputs);
  if (!inputs) throw Error('Missing project inputs');
  return inputs;
}

function checkStatus({ trace, plan }: State): Exclude<CheckState, 'baseline'> {
  if (trace === undefined) return 'pending';
  if (trace === null) return 'unavailable';
  if (trace.engine !== plan.engine) return 'fallback';
  return trace.pass ? 'passed' : 'failed';
}

function useSession(copy: LandingCopy) {
  const [state, set] = useState(initial);
  const [messages, post] = useState<ProjectMessage[]>([]);
  const [attachment, attach] = useState('');
  const [commands, setCommands] = useState<string[]>([]);
  const [piece, setPiece] = useState('');
  const [held, setHeld] = useState(false);
  const nextId = useRef(0);
  const replies = useRef(new Set<number>());
  const positions = useRef(new Map<string, { elapsed: number; cycle: number }>());
  const fileOffsets = useRef(new Map<string, number>());
  const logs = useRef(new Map<string, number>());
  useEffect(
    () => () => {
      for (const id of replies.current) clearTimeout(id);
      replies.current.clear();
    },
    [],
  );
  const change = useCallback((patch: Partial<Gallery>) => {
    set((previous) => {
      const chosen = { ...previous.chosen };
      const plan = { ...previous.plan, ...patch };
      for (const key of keys) {
        if (patch[key] !== undefined) chosen[key] = true;
      }
      if (
        previous.plan.edit === plan.edit &&
        keys.every((key) => previous.plan[key] === plan[key])
      ) {
        return { ...previous, chosen };
      }
      return { ...initial, plan, chosen, revision: previous.revision + 1 };
    });
    if (patch.art) setPiece('');
  }, []);
  function send(
    message: Pick<ProjectMessage, 'chapter' | 'step' | 'by' | 'text' | 'mode' | 'profile'>,
  ) {
    const id = ++nextId.current;
    const item = { ...message, id, target: attachment, reply: '' };
    post((all) => [...all, item]);
    attach('');
    const timer = window.setTimeout(() => {
      replies.current.delete(timer);
      post((all) =>
        all.map((m) =>
          m.id === id
            ? { ...m, reply: receipt(item.text, item.target, item.mode, item.profile, state.plan) }
            : m,
        ),
      );
    }, timeline.replyMs);
    replies.current.add(timer);
  }
  const verify = useCallback((trace: Trace | null, revision: number, run: number) => {
    set((s) =>
      s.revision === revision && s.run === run && s.trace === undefined ? { ...s, trace } : s,
    );
  }, []);
  function rerun() {
    set((s) => ({ ...s, trace: undefined, approved: false, run: s.run + 1 }));
  }
  function approve() {
    set((s) => (checkStatus(s) === 'passed' ? { ...s, approved: true } : s));
  }
  return {
    ...state,
    checkStatus: checkStatus(state),
    copy,
    change,
    messages,
    send,
    attachment,
    attach,
    commands,
    setCommands,
    piece,
    setPiece,
    positions,
    logs,
    fileOffsets,
    held,
    setHeld,
    verify,
    rerun,
    approve,
  };
}
type Session = ReturnType<typeof useSession>;
export type DemoTarget = 'web' | 'github';
type View = {
  covered: boolean;
  visit?: (key: ChapterKey) => void;
  openDemo?: (entry: DemoTarget) => void;
};
export const Navigation = createContext<View>({ covered: false });
const ProjectContext = createContext<Session | null>(null);
export function ProjectProvider({ children, copy }: { children: ReactNode; copy: LandingCopy }) {
  const value = useSession(copy);
  return (
    <ProjectContext.Provider value={value}>
      <ProjectInputs>{children}</ProjectInputs>
    </ProjectContext.Provider>
  );
}
export const useOptionalProject = () => useContext(ProjectContext);
export function useProject() {
  const project = useOptionalProject();
  if (!project) throw Error('Missing gallery session');
  return project;
}
export function useDrawCheck(plan: Gallery, active: boolean) {
  const { verify, revision, run, trace } = useProject();
  useEffect(() => {
    if (active && trace === undefined)
      return sampleDraws(plan, (result) => verify(result, revision, run));
  }, [active, trace, plan, revision, run, verify]);
}

export function useVisit() {
  const { visit } = useContext(Navigation);
  if (!visit) throw Error('A workspace needs chapter navigation');
  return visit;
}
export const demoButtons = {
  header: { variant: 'service', serviceStatus: 'running', size: 'md' },
  menu: { variant: 'service', serviceStatus: 'running', size: 'lg' },
  reply: { variant: 'ghost', size: 'inline' },
} as const;

export function useDemoAction() {
  const { openDemo } = useContext(Navigation);
  const { copy } = useProject();
  return openDemo
    ? {
        label: copy.access.action,
        'aria-haspopup': 'dialog' as const,
        onPress: () => openDemo('web'),
      }
    : undefined;
}
export function useProjectFiles() {
  const files = galleryFiles(useOptionalProject()?.plan ?? defaults);
  return fileOrder.map((key) => files[key]);
}
