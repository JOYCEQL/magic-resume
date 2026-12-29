import { ResumeTemplate } from "@/types/template";

export const purpleLineConfig: ResumeTemplate = {
  id: "purple-line",
  name: "紫线单栏",
  description: "居中页首、侧边照片与紫色细分隔线，紧凑清晰的单栏版式",
  thumbnail: "purple-line",
  layout: "purple-line",
  colorScheme: {
    primary: "#58128b",
    secondary: "#4b5563",
    background: "#ffffff",
    text: "#212529",
  },
  spacing: {
    sectionGap: 15,
    itemGap: 8,
    contentPadding: 32,
  },
  basic: {
    layout: "center",
  },
  availableSections: ["skills", "experience", "projects", "education", "selfEvaluation", "publications", "certificates"],
};
