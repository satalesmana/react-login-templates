import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "../../app/store";
import { decrement, increment, incrementByAmount } from "./counterSlice";

export function Counter() {
  const count = useSelector((state: RootState) => state.counter.value);
  const dispatch = useDispatch();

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
    backgroundColor: "#DCF7F3",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E6E8EC",
    padding: 20,
    alignItems: "center",
  },
  title: {
    color: "#20262B",
    fontSize: 16,
    fontWeight: "700",
  },
  count: {
    color: "#20BFC4",
    fontSize: 40,
    fontWeight: "700",
    marginVertical: 12,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  button: {
    backgroundColor: "#20BFC4",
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
    borderColor: "#20BFC4",
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  secondaryButtonText: {
    color: "#20BFC4",
    fontSize: 16,
    fontWeight: "700",
  },
});
