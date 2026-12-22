import SvgIcon, { type SvgIconProps } from "@mui/material/SvgIcon";

/**
 * Filled "disconnected" icon: two link halves with a gap and a slash. The ReUI `disconnect` icon
 * (`@reui/icons/default/filled/disconnect`) needs a paid licence key, so this is a local equivalent. It is
 * a drop-in: swap the import if the licensed icon is ever added.
 */
export function DisconnectIcon(props: SvgIconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M3.9 12a3.1 3.1 0 0 1 3.1-3.1h3V7H7a5 5 0 0 0 0 10h3v-1.9H7A3.1 3.1 0 0 1 3.9 12ZM17 7h-3v1.9h3a3.1 3.1 0 0 1 2.2 5.3l1.4 1.4A5 5 0 0 0 17 7ZM8 11v2h2.4l-2-2H8Zm8 0h-1.4l2 2H16v-2ZM4.2 3.3 2.8 4.7l16.5 16.5 1.4-1.4L4.2 3.3Z" />
    </SvgIcon>
  );
}
