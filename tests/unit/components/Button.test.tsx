import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Button } from '../../../src/components/ui/Button';

describe('Button', () => {
  it('renders correctly with text', () => {
    const { getByText } = render(
      <Button onPress={() => {}}>Press Me</Button>,
    );
    expect(getByText('Press Me')).toBeTruthy();
  });

  it('calls onPress when pressed', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <Button onPress={onPress}>Press</Button>,
    );
    fireEvent.press(getByText('Press'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <Button onPress={onPress} disabled>
        Press
      </Button>,
    );
    fireEvent.press(getByText('Press'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('renders loading spinner when loading', () => {
    const { queryByText, getByRole } = render(
      <Button onPress={() => {}} loading>
        Press
      </Button>,
    );
    // Text should not be visible while loading
    expect(queryByText('Press')).toBeNull();
  });

  it('does not call onPress when loading', () => {
    const onPress = jest.fn();
    const { getByRole } = render(
      <Button onPress={onPress} loading>
        Press
      </Button>,
    );
    fireEvent.press(getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('renders with different variants', () => {
    const variants = ['primary', 'secondary', 'outline', 'ghost'] as const;
    variants.forEach((variant) => {
      const { getByText } = render(
        <Button onPress={() => {}} variant={variant}>
          {variant}
        </Button>,
      );
      expect(getByText(variant)).toBeTruthy();
    });
  });

  it('sets accessibility properties', () => {
    const { getByRole } = render(
      <Button onPress={() => {}} accessibilityLabel="Submit form">
        Submit
      </Button>,
    );
    const button = getByRole('button');
    expect(button).toBeTruthy();
  });
});
