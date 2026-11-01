import './styles/globals.css';
import './styles/geist-fonts.css';

export * from './lib/utils';
export { recoverGhostModal, dismissGhostModal } from './lib/dismissGhostModal';
export * from './theme/geist-theme';
export * from './theme/GeistThemeProvider';

// Astryx primitives — re-exported for convenience.
// Prefer importing from '@qhxh/ui' in apps so the theme provider is always
// loaded through the package entry above.
export {
  AppShell,
  SideNav,
  TopNav,
  MobileNav,
  Button,
  IconButton,
  TextInput,
  NumberInput,
  TextArea,
  Selector,
  MultiSelector,
  CheckboxInput,
  CheckboxList,
  RadioList,
  Switch,
  TabList,
  Table,
  Card,
  ClickableCard,
  AlertDialog,
  DropdownMenu,
  ContextMenu,
  Toast,
  EmptyState,
  Center,
  Stack,
  Grid,
  Section,
  Text,
  Badge,
  Token,
  Link,
  List,
  Item,
  Breadcrumbs,
  Avatar,
  AvatarGroup,
  Divider,
  Calendar,
  DateInput,
  DateRangeInput,
  DateTimeInput,
  TimeInput,
  FileInput,
  FormLayout,
  InputGroup,
  Field,
  Banner,
  Markdown,
  VisuallyHidden,
  Kbd,
  DialogHeader,
  Heading,
} from '@astryxdesign/core';

export { Dialog } from './components/dialog';

// Domain / brand components kept in @qhxh/ui.
export * from './components/brand/brand-logo';
export * from './components/brand/thinking';
export * from './components/domain/empty-state';
export * from './components/domain/data-chart';
export * from './components/domain/stat-card';
export * from './components/domain/line-chart';
export * from './components/domain/bar-chart';
export * from './components/domain/pie-chart';
export * from './components/domain/radar-chart';
export * from './components/domain/audio-player';
export * from './components/domain/video-player';
export * from './components/domain/pdf-viewer';
export * from './components/domain/question-card';
export * from './components/domain/report-card';
export * from './components/domain/progress-bar';
export * from './components/domain/status-stepper';
export * from './components/domain/file-dropzone';
export * from './components/domain/attachment-row';
export * from './components/domain/teacher-avatar';
