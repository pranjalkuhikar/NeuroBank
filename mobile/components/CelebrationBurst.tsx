import React, { useEffect, useState } from "react";
import { Animated, Easing, Platform, Text, View } from "react-native";
import * as Haptics from "expo-haptics";

const CONFETTI = [
  { left: "6%", color: "#3b82f6", delay: 0, dur: 2300, dx: -18, rot: "280deg" },
  { left: "14%", color: "#34d399", delay: 250, dur: 2600, dx: 22, rot: "340deg" },
  { left: "23%", color: "#fbbf24", delay: 100, dur: 2100, dx: -12, rot: "240deg" },
  { left: "34%", color: "#ec4899", delay: 350, dur: 2500, dx: 16, rot: "360deg" },
  { left: "46%", color: "#6366f1", delay: 50, dur: 2200, dx: -20, rot: "300deg" },
  { left: "58%", color: "#22d3ee", delay: 300, dur: 2700, dx: 18, rot: "310deg" },
  { left: "69%", color: "#facc15", delay: 150, dur: 2300, dx: -14, rot: "260deg" },
  { left: "78%", color: "#8b5cf6", delay: 400, dur: 2400, dx: 24, rot: "390deg" },
  { left: "88%", color: "#10b981", delay: 200, dur: 2200, dx: -16, rot: "290deg" },
  { left: "94%", color: "#f43f5e", delay: 80, dur: 2500, dx: 12, rot: "320deg" },
];

const CHEER_EMOJIS = [
  { emoji: "🎉", left: "10%", top: "24%", delay: 0, dur: 2100, ex: -10, ex2: -18 },
  { emoji: "🥳", left: "22%", top: "16%", delay: 350, dur: 2400, ex: 8, ex2: 14 },
  { emoji: "✨", left: "35%", top: "12%", delay: 150, dur: 1900, ex: -6, ex2: -12 },
  { emoji: "🎊", left: "66%", top: "14%", delay: 250, dur: 2300, ex: 10, ex2: 16 },
  { emoji: "👏", left: "79%", top: "20%", delay: 450, dur: 2200, ex: -8, ex2: -14 },
  { emoji: "💸", left: "90%", top: "28%", delay: 100, dur: 2500, ex: 6, ex2: 12 },
];

export default function CelebrationBurst({
  label = "Congratulations!",
}: {
  label?: string;
}) {
  const [stickerProgress] = useState(() => new Animated.Value(0));
  const [emojiAnims] = useState(() =>
    CHEER_EMOJIS.map(() => new Animated.Value(0)),
  );
  const [confettiAnims] = useState(() =>
    CONFETTI.map(() => new Animated.Value(0)),
  );

  useEffect(() => {
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
    }

    Animated.timing(stickerProgress, {
      toValue: 1,
      duration: 550,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true,
    }).start();

    const emojiAnimations = emojiAnims.map((anim, idx) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(CHEER_EMOJIS[idx].delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: CHEER_EMOJIS[idx].dur,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      ),
    );

    const confettiAnimations = confettiAnims.map((anim, idx) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(CONFETTI[idx].delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: CONFETTI[idx].dur,
            easing: Easing.bezier(0.2, 0.7, 0.3, 1),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      ),
    );

    emojiAnimations.forEach((a) => a.start());
    confettiAnimations.forEach((a) => a.start());

    return () => {
      emojiAnimations.forEach((a) => a.stop());
      confettiAnimations.forEach((a) => a.stop());
    };
  }, [confettiAnims, emojiAnims, stickerProgress]);

  const stickerScale = stickerProgress.interpolate({
    inputRange: [0, 0.6, 1],
    outputRange: [0.6, 1.08, 1],
  });
  const stickerOpacity = stickerProgress.interpolate({
    inputRange: [0, 0.6, 1],
    outputRange: [0, 1, 1],
  });
  const stickerRotate = stickerProgress.interpolate({
    inputRange: [0, 0.6, 1],
    outputRange: ["-6deg", "2deg", "0deg"],
  });

  return (
    <>
      <View
        pointerEvents="none"
        className="absolute inset-0 overflow-hidden"
      >
        {CONFETTI.map((piece, idx) => {
          const anim = confettiAnims[idx];
          const translateY = anim.interpolate({
            inputRange: [0, 1],
            outputRange: [-18, 260],
          });
          const translateX = anim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, piece.dx],
          });
          const opacity = anim.interpolate({
            inputRange: [0, 0.15, 0.85, 1],
            outputRange: [0, 1, 1, 0],
          });
          const scale = anim.interpolate({
            inputRange: [0, 1],
            outputRange: [0.8, 1.05],
          });
          const rotate = anim.interpolate({
            inputRange: [0, 1],
            outputRange: ["0deg", piece.rot],
          });

          return (
            <Animated.View
              key={idx}
              style={{
                position: "absolute",
                top: -12,
                left: piece.left as any,
                width: 8,
                height: 10,
                borderRadius: 2,
                backgroundColor: piece.color,
                opacity,
                transform: [{ translateX }, { translateY }, { rotate }, { scale }],
              }}
            />
          );
        })}

        {CHEER_EMOJIS.map((item, idx) => {
          const anim = emojiAnims[idx];
          const translateY = anim.interpolate({
            inputRange: [0, 0.25, 0.65, 1],
            outputRange: [14, -18, -42, -74],
          });
          const translateX = anim.interpolate({
            inputRange: [0, 0.25, 0.65, 1],
            outputRange: [0, item.ex, item.ex2, item.ex2],
          });
          const scale = anim.interpolate({
            inputRange: [0, 0.25, 0.65, 1],
            outputRange: [0.5, 1.15, 1, 0.85],
          });
          const opacity = anim.interpolate({
            inputRange: [0, 0.25, 0.65, 1],
            outputRange: [0, 1, 1, 0],
          });

          return (
            <Animated.Text
              key={idx}
              style={{
                position: "absolute",
                left: item.left as any,
                top: item.top as any,
                fontSize: 26,
                opacity,
                transform: [{ translateX }, { translateY }, { scale }],
              }}
            >
              {item.emoji}
            </Animated.Text>
          );
        })}
      </View>

      <Animated.View
        style={{
          opacity: stickerOpacity,
          transform: [{ scale: stickerScale }, { rotate: stickerRotate }],
        }}
        className="mb-5 self-center flex-row items-center gap-2 rounded-full border border-amber-300/60 bg-amber-100 px-4 py-1.5 shadow-sm dark:border-amber-300/30 dark:bg-amber-400/20"
      >
        <Text className="text-base">🥳</Text>
        <Text className="text-xs font-extrabold uppercase tracking-[0.14em] text-amber-900 dark:text-amber-200">
          {label}
        </Text>
        <Text className="text-base">🎉</Text>
      </Animated.View>
    </>
  );
}
