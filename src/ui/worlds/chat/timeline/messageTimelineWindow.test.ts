import { describe, expect, it } from 'vitest';
import type { ChatMessage } from '../../../../types/domain';
import { resolveTimelineWindow } from './messageTimelineWindow';
import type { TimelineRenderItem } from './messageTimelineItems';

function buildMessage(index: number, role: ChatMessage['role'] = 'assistant'): ChatMessage {
  return {
    id: `message-${index}`,
    role,
    content: `message ${index}`,
    timestamp: index
  };
}

function buildItem(index: number, role: ChatMessage['role'] = 'assistant'): TimelineRenderItem {
  return {
    message: buildMessage(index, role),
    toolMessages: [],
    messageCycleIndex: index,
    userBubbleIndex: role === 'user' ? index : undefined,
    isAssistantContinuation: false,
    isTerminalAssistantInUserTurn: true
  };
}

describe('resolveTimelineWindow', () => {
  it('keeps short timelines whole', () => {
    const items = Array.from({ length: 8 }, (_, index) => buildItem(index));
    const window = resolveTimelineWindow(items, 'manual', null, {
      scrollTop: 0,
      viewportHeight: 520,
      rowHeights: {}
    });

    expect(window.isWindowed).toBe(false);
    expect(window.visibleItems).toHaveLength(8);
    expect(window.topSpacerHeight).toBe(0);
    expect(window.bottomSpacerHeight).toBe(0);
  });

  it('mounts only the tail on the first render before the WebView reports its height', () => {
    const items = Array.from({ length: 1000 }, (_, index) => buildItem(index));
    const first = resolveTimelineWindow(items, 'bottom', null, {
      scrollTop: 0, viewportHeight: 0, rowHeights: {}
    });
    expect(first.visibleItems).toHaveLength(9);
    expect(first.end).toBe(items.length);
    expect(first.topSpacerHeight).toBeGreaterThan(0);
    expect(first.bottomSpacerHeight).toBe(0);
  });

  it('jumps directly to a distant history result without mounting the gap', () => {
    const items = Array.from({ length: 1000 }, (_, index) => buildItem(index));
    const result = resolveTimelineWindow(items, 'manual', 'message-12', {
      scrollTop: 160000, viewportHeight: 640, rowHeights: {}
    });
    expect(result.visibleItems).toContain(items[12]);
    expect(result.visibleItems.length).toBeLessThanOrEqual(25);
  });

  it('keeps the history visible when switching away from a much longer chat', () => {
    const items = Array.from({ length: 64 }, (_, index) => buildItem(index));
    const last = resolveTimelineWindow(items, 'manual', null, {
      scrollTop: 160000, viewportHeight: 640, rowHeights: {}
    });
    expect(last.visibleItems).toContain(items[63]);
  });

  it('windows long timelines around the manual viewport', () => {
    const items = Array.from({ length: 96 }, (_, index) => buildItem(index));
    const window = resolveTimelineWindow(items, 'manual', null, {
      scrollTop: 4200,
      viewportHeight: 640,
      rowHeights: {}
    });

    expect(window.isWindowed).toBe(true);
    expect(window.start).toBeGreaterThan(0);
    expect(window.end).toBeLessThan(96);
    expect(window.visibleItems.length).toBeGreaterThan(8);
    expect(window.topSpacerHeight).toBeGreaterThan(0);
    expect(window.bottomSpacerHeight).toBeGreaterThan(0);
  });

  it('keeps the live tail visible while following bottom', () => {
    const items = Array.from({ length: 96 }, (_, index) => buildItem(index));
    const window = resolveTimelineWindow(items, 'bottom', null, {
      scrollTop: 0,
      viewportHeight: 640,
      rowHeights: {}
    });

    expect(window.isWindowed).toBe(true);
    expect(window.end).toBe(96);
    expect(window.visibleItems[window.visibleItems.length - 1]?.message.id).toBe('message-95');
    expect(window.topSpacerHeight).toBeGreaterThan(0);
    expect(window.bottomSpacerHeight).toBe(0);
  });

  it('keeps the reply-stage anchor mounted even when it is outside the viewport range', () => {
    const items = Array.from({ length: 96 }, (_, index) => buildItem(index));
    const window = resolveTimelineWindow(items, 'reply-stage', null, {
      scrollTop: 9000,
      viewportHeight: 640,
      rowHeights: {},
      anchorMessageId: 'message-12'
    });

    expect(window.isWindowed).toBe(true);
    expect(window.visibleItems.some((item) => item.message.id === 'message-12')).toBe(true);
    expect(window.start).toBeLessThanOrEqual(12);
    expect(window.end).toBeGreaterThan(12);
    expect(window.bottomSpacerHeight).toBeGreaterThan(0);
  });
});
