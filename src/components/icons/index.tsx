
import React from 'react';
import { cn } from "../../lib/utils.ts";

const IconBase = ({ children, className, ...props }: any) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={cn("shrink-0", className)} {...props}>
    {children}
  </svg>
);

export const PlusIcon = (props: any) => <IconBase {...props}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></IconBase>;
export const MinusIcon = (props: any) => <IconBase {...props}><line x1="5" y1="12" x2="19" y2="12"/></IconBase>;
export const SearchIcon = (props: any) => <IconBase {...props}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></IconBase>;
export const SettingsIcon = (props: any) => <IconBase {...props}><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.72v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></IconBase>;
export const PlayIcon = (props: any) => <IconBase {...props}><polygon points="5 3 19 12 5 21 5 3"/></IconBase>;
export const DownloadIcon = (props: any) => <IconBase {...props}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></IconBase>;
export const LayersIcon = (props: any) => <IconBase {...props}><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></IconBase>;
export const GridIcon = (props: any) => <IconBase {...props}><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></IconBase>;
export const TypeIcon = (props: any) => <IconBase {...props}><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></IconBase>;
export const ImageIcon = (props: any) => <IconBase {...props}><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></IconBase>;
export const MagicWandIcon = (props: any) => <IconBase {...props}><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></IconBase>;
export const ChevronRightIcon = (props: any) => <IconBase {...props}><path d="m9 18 6-6-6-6"/></IconBase>;
export const ChevronDownIcon = (props: any) => <IconBase {...props}><path d="m6 9 6 6 6-6"/></IconBase>;
export const RobotIcon = (props: any) => <IconBase {...props}><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></IconBase>;
export const SpinnerIcon = ({ className, ...props }: any) => <svg className={cn("animate-spin", className)} xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>;
export const ErrorDotIcon = (props: any) => <div className="w-2 h-2 rounded-full bg-red-500" {...props}/>;
export const SuccessCheckIcon = (props: any) => <IconBase className="text-green-500" {...props}><polyline points="20 6 9 17 4 12"/></IconBase>;

// Added Missing Icons
export const PropertiesIcon = (props: any) => <IconBase {...props}><path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M1 14h6"/><path d="M9 8h6"/><path d="M17 16h6"/></IconBase>;
export const ActualSizeIcon = (props: any) => <IconBase {...props}><circle cx="12" cy="12" r="10"/><text x="12" y="16" textAnchor="middle" fontSize="10" fill="currentColor" stroke="none">1</text></IconBase>;
export const FitContentIcon = (props: any) => <IconBase {...props}><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></IconBase>;
export const LayoutIcon = (props: any) => <IconBase {...props}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></IconBase>;
export const ChatIcon = (props: any) => <IconBase {...props}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></IconBase>;
export const HistoryIcon = (props: any) => <IconBase {...props}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></IconBase>;
export const GraphIcon = (props: any) => <IconBase {...props}><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="12" r="3"/><line x1="6" y1="9" x2="6" y2="15"/><line x1="8.5" y1="7.5" x2="15.5" y2="10.5"/><line x1="8.5" y1="16.5" x2="15.5" y2="13.5"/></IconBase>;
export const LogoIcon = (props: any) => <IconBase {...props}><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></IconBase>;
export const NodesIcon = (props: any) => <IconBase {...props}><rect x="2" y="2" width="8" height="8" rx="1"/><rect x="14" y="2" width="8" height="8" rx="1"/><rect x="2" y="14" width="8" height="8" rx="1"/><rect x="14" y="14" width="8" height="8" rx="1"/></IconBase>;
export const NodeItemIcon = (props: any) => <IconBase {...props}><rect x="4" y="4" width="16" height="16" rx="2" /></IconBase>;
export const ArrowUpIcon = (props: any) => <IconBase {...props}><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></IconBase>;

// Alias for compatibility
export const SearchIconLight = SearchIcon;
export const AnalyzeImageIcon = ImageIcon;
export const TextPromptIcon = TypeIcon;
export const GenerateImageIcon = ImageIcon;
export const EditImageIcon = MagicWandIcon;
export const PreviewImageIcon = ImageIcon;
export const GridPatternIcon = GridIcon;
export const RadialIcon = (props: any) => <IconBase {...props}><circle cx="12" cy="12" r="10"/><path d="M12 2v20"/><path d="M2 12h20"/></IconBase>;
export const DiagonalIcon = (props: any) => <IconBase {...props}><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="21" x2="21" y2="3"/></IconBase>;