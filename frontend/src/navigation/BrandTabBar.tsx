import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BORDER, COLORS, RADIUS, hardShadow } from '../theme/colors';
import { FONT } from '../theme/typography';
import type { IconName } from '../utils/labels';
import type { MainTabParamList } from './types';

// Tab bar sesuai komponen "TabBar" di Figma: urutan Peta, Ringkasan, Lapor, Tujuan, Profil.
// Lapor adalah aksi utama, jadi tampil sebagai tombol bulat amber yang menonjol di tengah.

const ICONS: Record<keyof MainTabParamList, IconName> = {
  Peta: 'map',
  Ringkasan: 'stats-chart',
  Lapor: 'add',
  Tujuan: 'navigate',
  Profil: 'person',
};

export const TAB_BAR_HEIGHT = 68;
const RAISED_SIZE = 64;

export default function BrandTabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]} testID="brand-tab-bar">
      {state.routes.map((route, index) => {
        const name = route.name as keyof MainTabParamList;
        const options = descriptors[route.key].options;
        const label = typeof options.tabBarLabel === 'string' ? options.tabBarLabel : name;
        const focused = state.index === index;
        const raised = name === 'Lapor';

        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
        };
        const onLongPress = () => navigation.emit({ type: 'tabLongPress', target: route.key });

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            onLongPress={onLongPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            testID={`tab-${name}`}
            style={styles.item}
          >
            {({ pressed }) => (
              <>
                {raised ? (
                  <View style={[styles.raised, pressed && styles.raisedPressed]}>
                    <Ionicons name={ICONS[name]} size={34} color={COLORS.ink} />
                  </View>
                ) : (
                  <View style={[styles.indicator, focused && styles.indicatorActive]}>
                    <Ionicons
                      name={(focused ? ICONS[name] : `${ICONS[name]}-outline`) as IconName}
                      size={22}
                      color={focused ? COLORS.ink : COLORS.muted}
                    />
                  </View>
                )}
                <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1}>
                  {label}
                </Text>
              </>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: COLORS.card,
    borderTopWidth: BORDER,
    borderTopColor: COLORS.ink,
    paddingTop: 6,
    minHeight: TAB_BAR_HEIGHT,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4, minHeight: 56 },
  indicator: {
    width: 56,
    height: 32,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: BORDER,
    borderColor: 'transparent',
  },
  indicatorActive: { backgroundColor: COLORS.primary, borderColor: COLORS.ink },
  raised: {
    width: RAISED_SIZE,
    height: RAISED_SIZE,
    marginTop: -RAISED_SIZE / 2,
    borderRadius: RAISED_SIZE / 2,
    backgroundColor: COLORS.primary,
    borderWidth: 2.5,
    borderColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...hardShadow(4),
  },
  raisedPressed: { transform: [{ translateX: 2 }, { translateY: 2 }], ...hardShadow(2) },
  label: { fontSize: 12, lineHeight: 16, fontFamily: FONT.semibold, color: COLORS.muted },
  labelActive: { fontFamily: FONT.extrabold, color: COLORS.ink },
});
