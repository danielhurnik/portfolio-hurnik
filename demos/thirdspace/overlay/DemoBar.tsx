import { useState } from "react";
import { Pressable, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { demoIsQuiet, demoSetQuiet } from "../src/api/demo/client";
import { palette, radius, type } from "../src/theme";

/** One switch: an evening with invitations, or one with none. */
export function DemoBar({ style }: { style?: StyleProp<ViewStyle> }) {
  const [quiet, setQuiet] = useState(demoIsQuiet());
  return (
    <View style={[{ flexDirection: "row", pointerEvents: "box-none" }, style]}>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          demoSetQuiet(!quiet);
          setQuiet(!quiet);
        }}
        hitSlop={8}
        style={{
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: radius.sm,
          backgroundColor: palette.bg,
        }}
      >
        <Text style={[type.micro, { color: palette.textDim, fontSize: 12 }]}>
          {quiet ? "Demo: show a busy night" : "Demo: show a quiet night"}
        </Text>
      </Pressable>
    </View>
  );
}
