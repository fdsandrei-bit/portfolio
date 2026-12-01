import type { DeviceKind } from '../content/cases';

const WIDTH: Record<DeviceKind, Record<'card' | 'carousel', string>> = {
  ipad: { card: '49%', carousel: '44%' },
  mac: { card: '80%', carousel: '72%' },
  phone: { card: '30%', carousel: '30%' },
};

/** Small flat device mockup used inside card thumbnails and the hero carousel. */
export function Device({ kind, src, size = 'card' }: { kind: DeviceKind; src: string; size?: 'card' | 'carousel' }) {
  return (
    <span className={`device device--${kind}`} style={{ width: WIDTH[kind][size] }}>
      <span className="device__bezel">
        {kind === 'phone' && <span className="device__notch" />}
        <span className="device__screen" style={{ backgroundImage: `url("${src}")` }} />
      </span>
    </span>
  );
}
