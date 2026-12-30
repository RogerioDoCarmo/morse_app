import type React from 'react';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { LocaleProvider } from './LocaleProvider';
import { PermissionGate, usePermissionGate } from './PermissionGate';
import { PortsProvider } from './PortsProvider';
import type { PermissionState } from '@/core/domain/permission';
import { createFakePorts, type FakePorts } from '@/testing/fakePorts';

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

/** Asks for the torch on demand and shows what the gate answered. */
function Probe(): React.JSX.Element {
  const { ensure } = usePermissionGate();
  const [answer, setAnswer] = useState<string>('unasked');
  return (
    <>
      <Text testID="answer">{answer}</Text>
      <Text testID="behind">still here</Text>
      <Pressable
        testID="ask"
        onPress={() => {
          void ensure('camera').then((granted) => {
            setAnswer(String(granted));
          });
        }}
      />
    </>
  );
}

async function mount(ports: FakePorts) {
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <PortsProvider ports={ports}>
        <LocaleProvider initialLocale="en">
          <PermissionGate>
            <Probe />
          </PermissionGate>
        </LocaleProvider>
      </PortsProvider>
    </SafeAreaProvider>,
  );
}

/** A fake whose permission answers are scripted. */
function portsAnswering(
  initial: PermissionState,
  afterRequest: PermissionState = { granted: true, canAskAgain: false },
): FakePorts {
  const ports = createFakePorts({}, initial);
  return {
    ...ports,
    permission: {
      ...ports.permission,
      request: async (kind) => {
        ports.calls.requested.push(kind);
        return afterRequest;
      },
    },
  };
}

/**
 * Queries past the gate on purpose. The app behind it is hidden from the
 * accessibility tree while the gate is up — which is the point — so a test
 * that wants to look at it has to say so.
 */
const behind = (testID: string): ReturnType<typeof screen.getByTestId> =>
  screen.getByTestId(testID, { includeHiddenElements: true });

const UNASKED: PermissionState = { granted: false, canAskAgain: true };
const BLOCKED: PermissionState = { granted: false, canAskAgain: false };

describe('when the permission is already held', () => {
  // No rationale, no prompt, nothing on screen: the gate is invisible in the
  // case that will be the common one after first use.
  it('answers yes without showing anything', async () => {
    const ports = portsAnswering({ granted: true, canAskAgain: false });
    await mount(ports);
    await fireEvent.press(screen.getByTestId('ask'));
    await waitFor(() => {
      expect(screen.getByTestId('answer')).toHaveTextContent('true');
    });
    expect(screen.queryByTestId('permission-camera')).toBeNull();
    expect(ports.calls.requested).toEqual([]);
  });
});

describe('when the permission has not been asked for', () => {
  it('shows the rationale before prompting the OS', async () => {
    const ports = portsAnswering(UNASKED);
    await mount(ports);
    await fireEvent.press(screen.getByTestId('ask'));
    await waitFor(() => {
      expect(screen.getByTestId('permission-camera')).toBeOnTheScreen();
    });
    // The OS has not been asked yet — that is the entire point.
    expect(ports.calls.requested).toEqual([]);
  });

  // A user asked for the torch mid-message should still have the message.
  it('covers the app without unmounting it', async () => {
    await mount(portsAnswering(UNASKED));
    await fireEvent.press(screen.getByTestId('ask'));
    await waitFor(() => {
      expect(screen.getByTestId('permission-camera')).toBeOnTheScreen();
    });
    expect(behind('behind')).toBeOnTheScreen();
  });

  // Covered is not the same as gone. Without this the app behind the gate is
  // still in the accessibility tree: a screen reader would read the Translator
  // through the rationale, and a tap would land on whatever sat underneath.
  it('takes the app behind it out of reach while it is up', async () => {
    await mount(portsAnswering(UNASKED));
    expect(screen.getByTestId('gate-underlay').props.accessibilityElementsHidden).toBe(
      false,
    );

    await fireEvent.press(screen.getByTestId('ask'));
    await waitFor(() => {
      expect(screen.getByTestId('permission-camera')).toBeOnTheScreen();
    });

    const covered = behind('gate-underlay').props;
    expect(covered.accessibilityElementsHidden).toBe(true);
    expect(covered.importantForAccessibility).toBe('no-hide-descendants');
    expect(covered.pointerEvents).toBe('none');
  });

  it('gives the app back once the gate closes', async () => {
    await mount(portsAnswering(UNASKED));
    await fireEvent.press(screen.getByTestId('ask'));
    await waitFor(() => {
      expect(screen.getByTestId('permission-camera')).toBeOnTheScreen();
    });
    // The only way past the rationale is the OS prompt — guideline 5.1.1(iv).
    // A denial closes the gate just as a grant does.
    await fireEvent.press(screen.getByTestId('permission-primary'));
    // ⚠️ Wait on the ANSWER, not on the gate unmounting. A positive signal
    // settles the moment it happens; a disappearance has to outlast the whole
    // unmount, and under a loaded parallel run that outran the default timeout.
    await waitFor(() => {
      expect(screen.getByTestId('answer')).toHaveTextContent('true');
    });
    await waitFor(() => {
      expect(screen.queryByTestId('permission-camera')).toBeNull();
    });
    expect(screen.getByTestId('gate-underlay').props.pointerEvents).toBe('auto');
  });

  it('prompts on allow, and answers yes once granted', async () => {
    const ports = portsAnswering(UNASKED);
    await mount(ports);
    await fireEvent.press(screen.getByTestId('ask'));
    await waitFor(() => {
      expect(screen.getByTestId('permission-camera')).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByTestId('permission-primary'));
    await waitFor(() => {
      expect(screen.getByTestId('answer')).toHaveTextContent('true');
    });
    expect(ports.calls.requested).toEqual(['camera']);
    expect(screen.queryByTestId('permission-camera')).toBeNull();
  });

  // ⚠️ THE GATE-LEVEL GUARD FOR GUIDELINE 5.1.1(iv). This used to assert the
  // opposite — that "Not now" answered no WITHOUT ever prompting. App Review
  // rejected 0.3.4 (13) for exactly that: "The user should always proceed to
  // the permission request after the message." A no is now the OS's no.
  it('cannot answer no without the OS being asked', async () => {
    const ports = portsAnswering(UNASKED, UNASKED);
    await mount(ports);
    await fireEvent.press(screen.getByTestId('ask'));
    await waitFor(() => {
      expect(screen.getByTestId('permission-camera')).toBeOnTheScreen();
    });
    expect(screen.queryByTestId('permission-dismiss')).toBeNull();
    await fireEvent.press(screen.getByTestId('permission-primary'));
    await waitFor(() => {
      expect(screen.getByTestId('answer')).toHaveTextContent('false');
    });
    expect(ports.calls.requested).toEqual(['camera']);
  });

  // Denying with asks left is an ordinary no: the screen closes and the app
  // carries on, and the next attempt may ask again.
  it('answers no when the OS prompt is denied but may be shown again', async () => {
    await mount(portsAnswering(UNASKED, UNASKED));
    await fireEvent.press(screen.getByTestId('ask'));
    await waitFor(() => {
      expect(screen.getByTestId('permission-camera')).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByTestId('permission-primary'));
    await waitFor(() => {
      expect(screen.getByTestId('answer')).toHaveTextContent('false');
    });
  });

  // The one case worth the extra state: the way forward has changed, so the
  // screen changes rather than closing and leaving the user to guess.
  it('turns into the blocked screen when that denial was the last ask', async () => {
    await mount(portsAnswering(UNASKED, BLOCKED));
    await fireEvent.press(screen.getByTestId('ask'));
    await waitFor(() => {
      expect(screen.getByTestId('permission-headline')).toHaveTextContent(
        'OmniMorse needs the torch',
      );
    });
    await fireEvent.press(screen.getByTestId('permission-primary'));
    await waitFor(() => {
      expect(screen.getByTestId('permission-headline')).toHaveTextContent(
        'Camera access is off',
      );
    });
    expect(behind('answer')).toHaveTextContent('unasked');
  });
});

describe('when the permission is blocked', () => {
  it('opens the blocked screen straight away, with no prompt offered', async () => {
    const ports = portsAnswering(BLOCKED);
    await mount(ports);
    await fireEvent.press(screen.getByTestId('ask'));
    await waitFor(() => {
      expect(screen.getByTestId('permission-primary')).toHaveTextContent('Open Settings');
    });
    expect(ports.calls.requested).toEqual([]);
  });

  it('opens the system settings and answers no, since the answer is elsewhere', async () => {
    const ports = portsAnswering(BLOCKED);
    await mount(ports);
    await fireEvent.press(screen.getByTestId('ask'));
    await waitFor(() => {
      expect(screen.getByTestId('permission-camera')).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByTestId('permission-primary'));
    await waitFor(() => {
      expect(screen.getByTestId('answer')).toHaveTextContent('false');
    });
    expect(ports.calls.settingsOpened).toBe(1);
  });
});

describe('the gate itself', () => {
  it('refuses to be used outside the provider', async () => {
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(render(<Probe />)).rejects.toThrow(
      'usePermissionGate must be used inside',
    );
    quiet.mockRestore();
  });
});
