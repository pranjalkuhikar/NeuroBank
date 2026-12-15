import { View, Text } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

type BrandLogoProps = {
  inverse?: boolean;
  compact?: boolean;
  markOnly?: boolean;
};

const BrandLogo = ({
  inverse = false,
  compact = false,
  markOnly = false,
}: BrandLogoProps) => {
  return (
    <View className="flex-row items-center gap-3">
      <View
        className={`items-center justify-center rounded-2xl border border-white/20 bg-blue-600 shadow-lg shadow-blue-700/25 ${
          compact ? "h-9 w-9" : "h-11 w-11"
        }`}
      >
        <Svg width={compact ? 17 : 21} height={compact ? 17 : 21} viewBox="0 0 40 40" fill="none">
          <Path
            d="M9 31V9L29 31V9"
            stroke="#ffffff"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M19 20L24 15H31"
            stroke="#ffffff"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.8}
          />
          <Circle cx="32" cy="15" r="2" fill="#ffffff" />
        </Svg>
      </View>
      {!markOnly && (
        <Text
          className={`font-semibold tracking-[-0.045em] ${
            inverse ? "text-white" : "text-black dark:text-white"
          } ${compact ? "text-base" : "text-xl"}`}
        >
          <Text className="font-extrabold">Neuro</Text>
          <Text className="font-medium">Bank</Text>
        </Text>
      )}
    </View>
  );
};

export default BrandLogo;
