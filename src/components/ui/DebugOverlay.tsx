import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { debugLog } from '../../utils/debugLog';

export const DebugOverlay: React.FC = () => {
  const [expanded, setExpanded] = useState(false);
  const [entries, setEntries] = useState(debugLog.getEntries());
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    return debugLog.subscribe(() => {
      setEntries([...debugLog.getEntries()]);
    });
  }, []);

  useEffect(() => {
    if (expanded) {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 50);
    }
  }, [entries.length, expanded]);

  if (!expanded) {
    return (
      <Pressable onPress={() => setExpanded(true)} style={styles.toggle}>
        <Text style={styles.toggleText}>
          Log ({entries.length})
        </Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Debug Log</Text>
        <View style={styles.headerButtons}>
          <Pressable onPress={() => debugLog.clear()} style={styles.headerBtn}>
            <Text style={styles.headerBtnText}>Clear</Text>
          </Pressable>
          <Pressable onPress={() => setExpanded(false)} style={styles.headerBtn}>
            <Text style={styles.headerBtnText}>X</Text>
          </Pressable>
        </View>
      </View>
      <ScrollView ref={scrollRef} style={styles.scroll}>
        {entries.map((e, i) => (
          <Text
            key={i}
            style={[
              styles.entry,
              e.level === 'warn' && styles.entryWarn,
              e.level === 'error' && styles.entryError,
            ]}
          >
            <Text style={styles.entryTime}>{e.time}</Text> {e.msg}
          </Text>
        ))}
        {entries.length === 0 && (
          <Text style={styles.entryEmpty}>No logs yet</Text>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  toggle: {
    position: 'absolute',
    bottom: 40,
    left: 12,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    zIndex: 9999,
  },
  toggleText: {
    color: '#8ECFC0',
    fontSize: 12,
    fontWeight: '600',
  },
  panel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '45%',
    backgroundColor: 'rgba(0,0,0,0.88)',
    zIndex: 9999,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.2)',
  },
  headerText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  headerBtn: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  headerBtnText: {
    color: '#8ECFC0',
    fontSize: 13,
    fontWeight: '600',
  },
  scroll: {
    flex: 1,
    paddingHorizontal: 10,
    paddingTop: 6,
  },
  entry: {
    color: '#E0E0E0',
    fontSize: 11,
    lineHeight: 16,
    fontFamily: 'Menlo',
    marginBottom: 2,
  },
  entryTime: {
    color: '#888888',
  },
  entryWarn: {
    color: '#F9E07F',
  },
  entryError: {
    color: '#EF476F',
  },
  entryEmpty: {
    color: '#666666',
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 8,
    textAlign: 'center',
  },
});
