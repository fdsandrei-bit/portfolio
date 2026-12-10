import type { DeviceKind } from '../content/cases';

const WIDTH: Record<DeviceKind, Record<'card' | 'carousel', string>> = {
  ipad: { card: '49%', carousel: '44%' },
  mac: { card: '80%', carousel: '72%' },
  phone: { card: '30%', carousel: '30%' },
};

/** 800px copy of a device screenshot (public/assets/thumbs), for small mockups. */
const thumb = (src: string) => src.replace('assets/', 'assets/thumbs/');

/**
 * Width of a ready-made mockup image relative to the CSS phone: the image
 * also holds the shadow and transparent margin around the phone.
 */
const MOCKUP_SCALE: Record<DeviceKind, number> = { phone: 743 / 539, ipad: 1, mac: 1 };

/** Small flat device mockup used inside card thumbnails and the hero carousel. */
export function Device({ kind, src, mockup, mockupWidth, mockupTop, size = 'card' }: { kind: DeviceKind; src: string; mockup?: string; mockupWidth?: string; mockupTop?: string; size?: 'card' | 'carousel' }) {
  if (mockup) {
    const w = mockupWidth ?? `calc(${WIDTH[kind][size]} * ${MOCKUP_SCALE[kind].toFixed(4)})`;
    // In the carousel the stage height varies, so CSS sizes the image by height.
    return <img className="device-img" src={mockup} alt="" style={size === 'card' ? { width: w, top: mockupTop } : undefined} />;
  }
  return (
    <span className={`device device--${kind}`} style={{ width: WIDTH[kind][size] }}>
      <span className="device__bezel">
        {kind === 'phone' && <span className="device__notch" />}
        <span className="device__screen" style={{ backgroundImage: `url("${thumb(src)}")` }} />
      </span>
    </span>
  );
}
