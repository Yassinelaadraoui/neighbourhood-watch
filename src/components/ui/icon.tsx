import { SymbolView, type AndroidSymbol, type SFSymbol } from 'expo-symbols';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

export type IconName = { ios: SFSymbol; android: AndroidSymbol };

export function Icon({
  name,
  size = 22,
  color,
  style,
}: {
  name: IconName;
  size?: number;
  color: ColorValue;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <SymbolView
      name={{ ios: name.ios, android: name.android, web: name.android }}
      size={size}
      tintColor={color}
      style={[{ width: size, height: size }, style]}
    />
  );
}

export const Icons = {
  map: { ios: 'map.fill', android: 'map' },
  feed: { ios: 'bubble.left.and.bubble.right.fill', android: 'forum' },
  alerts: { ios: 'bell.fill', android: 'notifications' },
  profile: { ios: 'person.crop.circle.fill', android: 'account_circle' },
  plus: { ios: 'plus', android: 'add' },
  camera: { ios: 'camera.fill', android: 'photo_camera' },
  check: { ios: 'checkmark.circle.fill', android: 'check_circle' },
  flag: { ios: 'flag.fill', android: 'flag' },
  location: { ios: 'location.fill', android: 'my_location' },
  pin: { ios: 'mappin.circle.fill', android: 'location_on' },
  close: { ios: 'xmark', android: 'close' },
  thumbsUp: { ios: 'hand.thumbsup.fill', android: 'thumb_up' },
  shield: { ios: 'checkmark.shield.fill', android: 'verified_user' },
  send: { ios: 'arrow.up.circle.fill', android: 'send' },
  chevron: { ios: 'chevron.right', android: 'chevron_right' },
  filters: { ios: 'slider.horizontal.3', android: 'tune' },
  comment: { ios: 'bubble.left.fill', android: 'chat_bubble' },
  layers: { ios: 'square.3.layers.3d', android: 'layers' },
  police: { ios: 'building.columns.fill', android: 'account_balance' },
} satisfies Record<string, IconName>;
