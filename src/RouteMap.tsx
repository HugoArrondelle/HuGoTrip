import React, { useState } from "react";
import { Pressable, View } from "react-native";
import Svg, {
  Path,
  Circle,
  Text as SvgText,
  G,
  Rect,
  Line,
  Defs,
  LinearGradient,
  Stop,
} from "react-native-svg";
import { Trip } from "./model";
import { Txt, usePalette } from "./ui";

export function CoverArt() {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 640 400"
      preserveAspectRatio="xMidYMid slice"
    >
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#AACDC7" />
          <Stop offset="1" stopColor="#E6E6C9" />
        </LinearGradient>
        <LinearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#6AADA8" />
          <Stop offset="1" stopColor="#17665F" />
        </LinearGradient>
      </Defs>
      <Rect width="640" height="400" fill="url(#sky)" />
      <Circle cx="490" cy="80" r="39" fill="#FAE7AF" />
      <Path
        d="M0 193 Q80 170 150 194 T330 188 T640 192 V400 H0"
        fill="url(#sea)"
      />
      <Path
        d="M0 255 Q15 215 26 145 Q39 100 59 104 L80 60 Q105 41 126 80 L139 124 Q161 90 181 128 L205 215 L247 266Z"
        fill="#387669"
      />
      <Path
        d="M0 263 L46 158 L61 211 L84 103 L112 178 L131 151 L168 244 L237 267Z"
        fill="#225C50"
      />
      <Path
        d="M429 230 L452 192 L463 145 Q481 108 496 147 L512 189 L528 171 L556 236Z"
        fill="#578F79"
      />
      <Path d="M0 382 Q145 343 285 355 T640 338 V400 H0" fill="#E7D7AA" />
      <Path
        d="M0 371 Q147 333 285 346 T640 328"
        fill="none"
        stroke="#B6D7BC"
        strokeWidth="6"
      />
      <Path d="M334 283 L411 283 L396 293 L344 291Z" fill="#704834" />
      <Path
        d="M362 281 L364 235 L368 235 L369 281 M352 237 L385 237"
        stroke="#4A4736"
        strokeWidth="3"
      />
      <Path
        d="M354 297 Q379 301 403 295 M268 252 L325 252 M500 269 L567 269 M217 311 L265 311"
        stroke="#9DC8B9"
        opacity=".55"
        strokeWidth="2"
      />
    </Svg>
  );
}

export { InteractiveMap as RouteMap } from "./InteractiveMap";
