import { ZoomControls, type ZoomControlsProps } from '@/components/ui/ZoomControls';

export type ViewerZoomControlsProps = ZoomControlsProps;

export function ViewerZoomControls(props: ViewerZoomControlsProps) {
  return <ZoomControls {...props} />;
}
