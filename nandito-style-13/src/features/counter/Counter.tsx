import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { decrement, increment, incrementByAmount } from "./counterSlice";

export function Counter() {
  const count = useAppSelector((state) => state.counter.value);
  const dispatch = useAppDispatch();

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Redux Counter</Text>
      <Text style={styles.count}>{count}</Text>
      <View style={styles.row}>
        <Pressable
          style={styles.button}
          onPress={() => dispatch(decrement())}
          accessibilityRole="button"
          accessibilityLabel="Decrement value"
        >
          <Text style={styles.buttonText}>- 1</Text>
        </Pressable>
        <Pressable
          style={styles.button}
          onPress={() => dispatch(increment())}
          accessibilityRole="button"
          accessibilityLabel="Increment value"
        >
          <Text style={styles.buttonText}>+ 1</Text>
        </Pressable>
      </View>
      <Pressable
        style={styles.secondaryButton}
        onPress={() => dispatch(incrementByAmount(5))}
        accessibilityRole="button"
      >
        <Text style={styles.secondaryButtonText}>+ 5</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "100%",
    backgroundColor: "#EEF2FF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E0E7FF",
    padding: 20,
    alignItems: "center",
  },
  title: {
    color: "#171717",
    fontSize: 16,
    fontWeight: "700",
  },
  count: {
    color: "#4F46E5",
    fontSize: 40,
    fontWeight: "700",
    marginVertical: 12,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  button: {
    backgroundColor: "#4F46E5",
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  secondaryButton: {
    marginTop: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#4F46E5",
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  secondaryButtonText: {
    color: "#4F46E5",
    fontSize: 16,
    fontWeight: "700",
  },
});
