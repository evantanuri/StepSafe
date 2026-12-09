import { fireEvent, render, screen } from '@testing-library/react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import BrandTabBar from '../src/navigation/BrandTabBar';

const ORDER = ['Peta', 'Ringkasan', 'Lapor', 'Tujuan', 'Profil'];

function setup(activeIndex = 0) {
  const routes = ORDER.map((name) => ({ key: `${name}-key`, name, params: undefined }));
  const descriptors = Object.fromEntries(
    routes.map((route) => [route.key, { options: { tabBarLabel: route.name } }]),
  );
  const navigation = {
    emit: jest.fn(() => ({ defaultPrevented: false })),
    navigate: jest.fn(),
  };
  const props = {
    state: { index: activeIndex, routes },
    descriptors,
    navigation,
    insets: { top: 0, bottom: 0, left: 0, right: 0 },
  };
  return { props: props as unknown as BottomTabBarProps, navigation };
}

describe('BrandTabBar', () => {
  it('menampilkan tab dengan urutan Peta, Ringkasan, Lapor, Tujuan, Profil', async () => {
    const { props } = setup();
    await render(<BrandTabBar {...props} />);
    expect(screen.getAllByRole('tab').map((tab) => tab.props.accessibilityLabel)).toEqual(ORDER);
    expect(screen.getByRole('tab', { name: 'Peta' })).toBeSelected();
  });

  it('tombol Lapor di tengah membuka tab Lapor', async () => {
    const { props, navigation } = setup(0);
    await render(<BrandTabBar {...props} />);
    await fireEvent.press(screen.getByTestId('tab-Lapor'));
    expect(navigation.navigate).toHaveBeenCalledWith('Lapor', undefined);
  });

  it('tidak bernavigasi ulang saat tab aktif ditekan', async () => {
    const { props, navigation } = setup(1);
    await render(<BrandTabBar {...props} />);
    await fireEvent.press(screen.getByTestId('tab-Ringkasan'));
    expect(navigation.emit).toHaveBeenCalled();
    expect(navigation.navigate).not.toHaveBeenCalled();
  });
});
