import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/** Height of each row. Rows must fit it, since positions are worked out from it. */
export const REORDER_ROW_HEIGHT = 70;
const GAP = 12;
const SLOT = REORDER_ROW_HEIGHT + GAP;

type Props<T extends { id: string }> = {
  items: T[];
  /** Draws a row's content; the list adds the drag handle on the right. */
  renderItem: (item: T) => ReactNode;
  /** Name read by screen readers, such as the category's name. */
  getLabel: (item: T) => string;
  onReorder: (items: T[]) => void;
  /** Lets the screen stop scrolling while a row is held. */
  onDragActiveChange?: (isActive: boolean) => void;
};

function move<T>(list: T[], from: number, to: number) {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** A list whose rows are dragged into a new order by their handles. */
export function ReorderableList<T extends { id: string }>({
  items,
  renderItem,
  getLabel,
  onReorder,
  onDragActiveChange,
}: Props<T>) {
  // While a row is held, the order it would drop into; `null` otherwise.
  const [dragOrder, setDragOrder] = useState<string[] | null>(null);
  const byId = new Map(items.map((item) => [item.id, item]));
  const ids = dragOrder ?? items.map(({ id }) => id);

  function handleMove(id: string, y: number) {
    const target = Math.min(Math.max(Math.round(y / SLOT), 0), ids.length - 1);
    const from = ids.indexOf(id);
    if (from !== target) setDragOrder(move(ids, from, target));
  }

  function handleEnd() {
    const order = dragOrder;
    setDragOrder(null);
    onDragActiveChange?.(false);
    if (order && order.some((id, index) => id !== items[index]?.id)) {
      onReorder(order.map((id) => byId.get(id)!));
    }
  }

  function moveBy(index: number, offset: number) {
    const target = index + offset;
    if (target >= 0 && target < items.length) onReorder(move(items, index, target));
  }

  return (
    <View style={{ height: Math.max(ids.length * SLOT - GAP, 0) }}>
      {ids.map((id, index) => {
        const item = byId.get(id);
        if (!item) return null;
        return (
          <DraggableRow
            key={id}
            slot={index}
            label={getLabel(item)}
            onStart={() => {
              setDragOrder(ids);
              onDragActiveChange?.(true);
            }}
            onMove={(y) => handleMove(id, y)}
            onEnd={handleEnd}
            onMoveBy={(offset) => moveBy(index, offset)}
          >
            {renderItem(item)}
          </DraggableRow>
        );
      })}
    </View>
  );
}

type RowProps = {
  slot: number;
  label: string;
  onStart: () => void;
  onMove: (y: number) => void;
  onEnd: () => void;
  onMoveBy: (offset: number) => void;
  children: ReactNode;
};

function DraggableRow({ slot, label, onStart, onMove, onEnd, onMoveBy, children }: RowProps) {
  const theme = useTheme();
  const [y] = useState(() => new Animated.Value(slot * SLOT));
  const [isDragging, setIsDragging] = useState(false);
  // Where the drag began: the row's position and the finger's, so moves are measured from them.
  const startY = useRef(0);
  const startPageY = useRef(0);

  // Glide to the row's place, except while the user is holding it.
  useEffect(() => {
    if (!isDragging) {
      Animated.spring(y, { toValue: slot * SLOT, useNativeDriver: true, bounciness: 4 }).start();
    }
  }, [slot, isDragging, y]);

  function finish() {
    setIsDragging(false);
    onEnd();
  }

  return (
    <Animated.View
      style={[
        styles.row,
        {
          transform: [{ translateY: y }, { scale: isDragging ? 1.03 : 1 }],
          zIndex: isDragging ? 1 : 0,
          elevation: isDragging ? 6 : 0,
          shadowColor: theme.shadow,
          shadowOpacity: isDragging ? 0.15 : 0,
        },
      ]}
      accessible
      accessibilityLabel={label}
      accessibilityHint="Use the actions to move it up or down"
      accessibilityActions={[
        { name: 'moveUp', label: 'Move up' },
        { name: 'moveDown', label: 'Move down' },
      ]}
      onAccessibilityAction={({ nativeEvent }) =>
        onMoveBy(nativeEvent.actionName === 'moveUp' ? -1 : 1)
      }
    >
      <View style={styles.content}>{children}</View>
      <View
        style={styles.handle}
        hitSlop={8}
        accessibilityLabel={`Drag ${label}`}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        // Keep the drag even if the screen's scroll view asks for the touch.
        onResponderTerminationRequest={() => false}
        onResponderGrant={({ nativeEvent }) => {
          y.stopAnimation();
          startY.current = slot * SLOT;
          startPageY.current = nativeEvent.pageY;
          setIsDragging(true);
          onStart();
          // Returning true stops the native scroll view from taking over the drag.
          return true;
        }}
        onResponderMove={({ nativeEvent }) => {
          const next = startY.current + nativeEvent.pageY - startPageY.current;
          y.setValue(next);
          onMove(next);
        }}
        onResponderRelease={finish}
        onResponderTerminate={finish}
      >
        <MaterialIcons name="drag-indicator" size={26} color={theme.textSecondary} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: REORDER_ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
  },
  content: {
    flex: 1,
    height: '100%',
  },
  handle: {
    position: 'absolute',
    right: 4,
    width: 48,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
