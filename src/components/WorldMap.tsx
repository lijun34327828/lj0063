import type { SVGProps } from 'react';

interface WorldMapProps extends SVGProps<SVGSVGElement> {
  width?: number;
  height?: number;
}

export default function WorldMap({ width = 1400, height = 700, ...props }: WorldMapProps) {
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid meet"
      {...props}
    >
      <defs>
        <linearGradient id="oceanGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0A1628" />
          <stop offset="100%" stopColor="#050B18" />
        </linearGradient>
        <radialGradient id="glow1" cx="30%" cy="25%" r="50%">
          <stop offset="0%" stopColor="rgba(59,130,246,0.08)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
        <radialGradient id="glow2" cx="75%" cy="70%" r="45%">
          <stop offset="0%" stopColor="rgba(212,175,55,0.05)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
      </defs>

      {/* Ocean / Background */}
      <rect width={width} height={height} fill="url(#oceanGrad)" />
      <rect width={width} height={height} fill="url(#glow1)" />
      <rect width={width} height={height} fill="url(#glow2)" />

      {/* Graticule */}
      <g opacity="0.08" stroke="#3B82F6" strokeWidth="0.5" fill="none">
        {Array.from({ length: 13 }).map((_, i) => (
          <line
            key={`v-${i}`}
            x1={(i * width) / 12}
            y1={0}
            x2={(i * width) / 12}
            y2={height}
          />
        ))}
        {Array.from({ length: 7 }).map((_, i) => (
          <line
            key={`h-${i}`}
            x1={0}
            y1={(i * height) / 6}
            x2={width}
            y2={(i * height) / 6}
          />
        ))}
        <ellipse cx={width / 2} cy={height / 2} rx={width / 2 - 20} ry={height / 2 - 20} strokeWidth="1" />
        <ellipse cx={width / 2} cy={height / 2} rx={width / 4} ry={height / 4} strokeWidth="0.5" />
      </g>

      {/* Simplified World Map - Continents (stylized) */}
      <g className="continents">
        {/* North America */}
        <path
          d="M 100 150 Q 130 110 200 100 Q 280 85 340 110 Q 390 130 410 180 Q 420 220 400 260 Q 380 290 340 310 Q 310 330 270 325 Q 240 320 210 300 Q 180 280 160 250 Q 130 220 110 190 Q 95 170 100 150 Z
             M 280 310 Q 260 340 250 370 Q 240 390 260 410 Q 280 420 300 405 Q 310 390 310 370 Q 310 345 300 330 Q 295 320 280 310 Z"
          className="country-path"
        />
        {/* Greenland */}
        <path
          d="M 430 80 Q 460 60 500 70 Q 530 85 535 110 Q 540 135 520 155 Q 500 170 475 165 Q 450 155 435 135 Q 420 115 430 80 Z"
          className="country-path"
        />
        {/* South America */}
        <path
          d="M 330 420 Q 355 405 380 410 Q 410 420 420 450 Q 430 490 425 530 Q 420 570 405 600 Q 390 625 370 630 Q 350 635 340 615 Q 325 590 315 555 Q 305 515 305 475 Q 305 445 330 420 Z"
          className="country-path"
        />
        {/* Europe */}
        <path
          d="M 600 155 Q 625 140 660 140 Q 700 140 730 155 Q 755 170 750 195 Q 745 215 725 230 Q 705 240 680 235 Q 655 230 635 215 Q 615 200 600 180 Q 590 170 600 155 Z
             M 600 180 Q 585 195 570 210 Q 560 225 575 240 Q 590 250 605 240 Q 620 230 620 215 Q 615 200 600 180 Z"
          className="country-path"
        />
        {/* Africa */}
        <path
          d="M 605 260 Q 630 245 670 245 Q 705 245 735 260 Q 765 275 775 310 Q 785 350 775 390 Q 765 430 750 460 Q 730 490 710 505 Q 690 515 670 505 Q 645 490 630 465 Q 615 440 605 405 Q 595 370 590 330 Q 585 295 605 260 Z
             M 650 510 Q 670 525 690 540 Q 710 555 695 575 Q 680 590 660 580 Q 645 565 645 545 Q 645 528 650 510 Z"
          className="country-path"
        />
        {/* Middle East */}
        <path
          d="M 750 240 Q 775 230 800 240 Q 825 250 830 275 Q 835 300 820 315 Q 800 325 780 315 Q 765 305 760 285 Q 755 265 750 240 Z"
          className="country-path"
        />
        {/* Asia */}
        <path
          d="M 755 130 Q 800 110 870 105 Q 950 95 1030 115 Q 1100 130 1150 160 Q 1190 185 1200 220 Q 1205 260 1185 290 Q 1165 315 1130 325 Q 1095 335 1060 325 Q 1025 315 1000 295 Q 975 275 955 255 Q 935 235 915 225 Q 895 215 875 215 Q 855 215 835 215 Q 815 215 800 200 Q 785 185 775 165 Q 760 148 755 130 Z
             M 1050 330 Q 1080 345 1110 365 Q 1140 385 1135 405 Q 1125 420 1100 415 Q 1075 405 1055 385 Q 1040 365 1035 350 Q 1035 340 1050 330 Z
             M 950 260 Q 980 280 1000 305 Q 1010 325 990 345 Q 970 355 950 345 Q 930 330 925 305 Q 925 285 950 260 Z
             M 1150 330 Q 1175 345 1200 360 Q 1225 375 1220 395 Q 1205 405 1185 395 Q 1165 380 1155 360 Q 1148 345 1150 330 Z"
          className="country-path"
        />
        {/* India */}
        <path
          d="M 915 310 Q 945 300 975 310 Q 995 320 995 345 Q 995 375 980 405 Q 965 430 945 445 Q 925 455 910 435 Q 895 410 885 375 Q 878 345 885 325 Q 895 315 915 310 Z"
          className="country-path"
        />
        {/* Southeast Asia / Indonesia */}
        <path
          d="M 1060 390 Q 1090 385 1120 395 Q 1145 405 1145 425 Q 1140 440 1115 445 Q 1090 450 1070 440 Q 1050 430 1050 410 Q 1050 398 1060 390 Z
             M 1000 440 Q 1030 438 1060 448 Q 1080 455 1070 470 Q 1055 480 1030 475 Q 1005 470 990 460 Q 985 450 1000 440 Z
             M 1150 450 Q 1170 448 1190 455 Q 1205 462 1195 475 Q 1180 482 1160 478 Q 1140 472 1138 463 Q 1140 455 1150 450 Z"
          className="country-path"
        />
        {/* Japan */}
        <path
          d="M 1230 230 Q 1245 220 1255 235 Q 1265 255 1260 280 Q 1252 300 1238 310 Q 1225 318 1215 305 Q 1205 288 1208 265 Q 1212 245 1230 230 Z
             M 1240 320 Q 1255 315 1265 330 Q 1275 348 1268 360 Q 1258 370 1242 365 Q 1228 358 1225 342 Q 1225 330 1240 320 Z"
          className="country-path"
        />
        {/* Australia */}
        <path
          d="M 1100 500 Q 1135 485 1180 490 Q 1225 495 1255 515 Q 1280 535 1280 565 Q 1280 595 1255 610 Q 1230 620 1195 615 Q 1160 608 1135 590 Q 1115 572 1100 545 Q 1090 520 1100 500 Z
             M 1290 625 Q 1310 620 1320 635 Q 1325 650 1310 658 Q 1295 663 1285 650 Q 1280 638 1290 625 Z"
          className="country-path"
        />
        {/* UK / Ireland */}
        <path
          d="M 605 150 Q 618 142 628 152 Q 638 165 630 180 Q 620 190 608 185 Q 598 175 600 162 Q 602 155 605 150 Z
             M 590 155 Q 600 148 608 158 Q 614 170 605 178 Q 594 184 586 175 Q 580 165 590 155 Z"
          className="country-path"
        />
        {/* Iceland */}
        <path
          d="M 535 140 Q 555 132 572 140 Q 585 150 578 165 Q 565 174 548 170 Q 532 162 528 150 Q 530 143 535 140 Z"
          className="country-path"
        />
        {/* Madagascar */}
        <path
          d="M 765 460 Q 780 455 790 470 Q 798 488 792 510 Q 785 528 772 532 Q 760 535 752 522 Q 746 505 748 485 Q 750 470 765 460 Z"
          className="country-path"
        />
        {/* New Zealand */}
        <path
          d="M 1325 590 Q 1345 582 1355 595 Q 1362 612 1352 628 Q 1340 640 1325 632 Q 1312 620 1310 605 Q 1312 595 1325 590 Z"
          className="country-path"
        />
        {/* Philippines */}
        <path
          d="M 1180 380 Q 1195 375 1205 388 Q 1212 405 1202 418 Q 1190 428 1178 420 Q 1168 408 1168 395 Q 1170 385 1180 380 Z"
          className="country-path"
        />
        {/* Korea */}
        <path
          d="M 1208 278 Q 1220 275 1228 285 Q 1235 298 1228 310 Q 1218 318 1208 312 Q 1198 304 1198 292 Q 1200 282 1208 278 Z"
          className="country-path"
        />
        {/* Taiwan */}
        <path
          d="M 1195 358 Q 1205 355 1210 365 Q 1214 375 1208 382 Q 1200 387 1192 382 Q 1186 374 1187 365 Q 1189 360 1195 358 Z"
          className="country-path"
        />
        {/* Sri Lanka */}
        <path
          d="M 962 458 Q 972 454 978 462 Q 982 472 976 480 Q 968 486 958 482 Q 952 474 952 465 Q 954 460 962 458 Z"
          className="country-path"
        />
        {/* Cuba / Caribbean */}
        <path
          d="M 320 305 Q 345 300 365 308 Q 378 315 370 323 Q 355 328 335 325 Q 318 320 315 312 Q 316 308 320 305 Z"
          className="country-path"
        />
        {/* Hawaii */}
        <path
          d="M 185 328 Q 195 325 200 332 Q 204 340 198 345 Q 190 348 184 343 Q 178 338 180 332 Q 182 329 185 328 Z"
          className="country-path"
        />
      </g>
    </svg>
  );
}
