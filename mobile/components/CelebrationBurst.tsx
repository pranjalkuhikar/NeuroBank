import React, { useEffect, useState } from "react";
import { Animated, Easing, Platform, Text, View } from "react-native";
import * as Haptics from "expo-haptics";

const CONFETTI = [
  { left: "8%", color: "#3b82f6", delay: 0, dx: -14 },
  { left: "18%", color: "#10b981", delay: 120, dx: 16 },
  { left: "30%", color: "#f59e0b", delay: 60, dx: -10 },
  { left: "44%", color: "#ec4899", delay: 180, dx: 12 },
  { left: "58%", color: "#6366f1", delay: 40, dx: -16 },
  { left: "72%", color: "#06b6d4", delay: 150, dx: 14 },
  { left: "84%", color: "#eab308", delay: 80, dx: -12 },
  { left: "92%", color: "#f43f5e", delay: 200, dx: 10 },
];

const CHEER_EMOJIS = [
  { emoji: "🎉", left: "10%", top: 36, dx: -10 },
  { emoji: "🥳", left: "24%", top: 20, dx: 8 },
  { emoji: "✨", left: "40%", top: 14, dx: -6 },
  { emoji: "🎊", left: "62%", top: 18, dx: 8 },
  { emoji: "👏", left: "78%", top: 28, dx: -8 },
  { emoji: "💸", left: "88%", top: 44, dx: 6 },
];

export default function CelebrationBurst({
  label = "Congratulations!",
}: {
  label?: string;
}) {
  const [stickerScale] = useState(() => new Animated.Value(0.65));
  const [stickerOpacity] = useState(() => new Animated.Value(0));
  const [cheerLoop] = useState(() => new Animated.Value(0));
  const [confettiAnims] = useState(() =>
    CONFETTI.map(() => new Animated.Value(0)),
  );

  useEffect(() => {
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
    }

    Animated.parallel([
      Animated.spring(stickerScale, {
        toValue: 1,
        friction: 5,
        tension: 90,
        useNativeDriver: true,
      }),
      Animated.timing(stickerOpacity, {
        toValue: 1,
        duration: 320,
        useNativeDriver: true,
      }),
    ]).start();

    const cheerAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(cheerLoop, {
          toValue: 1,
          duration: 1400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(cheerLoop, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    );

    const confettiAnimations = confettiAnims.map((anim, idx) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(CONFETTI[idx].delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 2100,
            easing: Easing.out(Easing.quad),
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

    cheerAnimation.start();
    confettiAnimations.forEach((a) => a.start());

    return () => {
      cheerAnimation.stop();
      confettiAnimations.forEach((a) => a.stop());
    };
  }, [cheerLoop, confettiAnims, stickerOpacity, stickerScale]);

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
            outputRange: [-12, 240],
          });
          const translateX = anim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, piece.dx],
          });
          const opacity = anim.interpolate({
            inputRange: [0, 0.15, 0.85, 1],
            outputRange: [0, 1, 1, 0],
          });
          const rotate = anim.interpolate({
            inputRange: [0, 1],
            outputRange: ["0deg", "320deg"],
          });

          return (
            <Animated.View
              key={idx}
              style={{
                position: "absolute",
                top: 0,
                left: piece.left as any,
                width: 8,
                height: 10,
                borderRadius: 2,
                backgroundColor: piece.color,
                opacity,
                transform: [{ translateY }, { translateX }, { rotate }],
              }}
            />
          );
        })}

        {CHEER_EMOJIS.map((item, idx) => {
          const translateY = cheerLoop.interpolate({
            inputRange: [0, 1],
            outputRange: [8, -28],
          });
          const translateX = cheerLoop.interpolate({
            inputRange: [0, 1],
            outputRange: [0, item.dx],
          });
          const opacity = cheerLoop.interpolate({
            inputRange: [0, 0.2, 0.8, 1],
            outputRange: [0.35, 1, 1, 0.35],
          });

          return (
            <Animated.Text
              key={idx}
              style={{
                position: "absolute",
                left: item.left as any,
                top: item.top,
                fontSize: 22,
                opacity,
                transform: [{ translateY }, { translateX }],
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
          transform: [{ scale: stickerScale }],
        }}
        className="mb-4 self-center flex-row items-center gap-2 rounded-full border border-amber-300/60 bg-amber-100 px-4 py-1.5 dark:border-amber-300/30 dark:bg-amber-400/20"
      >
        <Text className="text-base">🥳</Text>
        <Text className="text-[11px] font-black uppercase tracking-[0.14em] text-amber-900 dark:text-amber-200">
          {label}
        </Text>
        <Text className="text-base">🎉</Text>
      </Animated.View>
    </>
  );
}
