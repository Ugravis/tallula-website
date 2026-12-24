const Icon = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const SoundOn = () => <Icon><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11" /></Icon>;
export const SoundOff = () => <Icon><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5" /></Icon>;
export const Letters = () => <Icon><path d="M3 18 7.5 6 12 18M4.6 14h5.8M14 18l3-8 3 8M15 15.4h4" /></Icon>;
export const Sun = () => <Icon><path d="M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 5.5v3M4.8 9.6l2 2M19.2 9.6l-2 2" /></Icon>;
export const Night = () => <Icon><path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z" /></Icon>;
export const More = () => <Icon><path d="M4 7h16M4 12h16M4 17h10" /></Icon>;
export const Instagram = () => <Icon><rect x="4" y="4" width="16" height="16" rx="4.5" /><circle cx="12" cy="12" r="3.7" /><path d="M16.6 7.4h.01" /></Icon>;
export const Close = () => <Icon><path d="M5.5 5.5l13 13M18.5 5.5l-13 13" /></Icon>;
export const HeartIcon = () => <Icon><path d="M12 19.5C6.500 15.400 4 12.600 4 9.400A4.300 4.300 0 0 1 12 7.200A4.300 4.300 0 0 1 20 9.400C20 12.600 17.500 15.400 12 19.500z" /></Icon>;
export const Thread = () => <Icon><path d="M4 5.5h16v10.5h-9L6.5 20v-4H4zM8 9.3h8M8 12.3h5" /></Icon>;
export const List = () => <Icon><path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" /></Icon>;
export const Drop = () => <Icon><path d="M12 3.5c3.5 4.6 5.5 7.6 5.5 10.4a5.5 5.5 0 0 1-11 0C6.500 11.100 8.500 8.100 12 3.500z" /></Icon>;
