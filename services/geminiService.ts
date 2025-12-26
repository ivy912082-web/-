
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export async function analyzeInventory(inventoryData: any, materials: any) {
  const prompt = `
    你是一位專業的倉庫物料分析師。請分析以下包材庫存數據，並提供建議：
    1. 哪些物料庫存過低，需要補貨？
    2. 儲位利用率如何？
    3. 有無優化建議？

    庫存數據：${JSON.stringify(inventoryData)}
    物料定義：${JSON.stringify(materials)}

    請以 JSON 格式回傳，結構如下：
    {
      "alerts": ["警告內容1", "警告內容2"],
      "recommendations": ["建議1", "建議2"],
      "summary": "一句話總結目前的庫存狀態"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return {
      alerts: ["AI 分析暫時不可用"],
      recommendations: ["請手動檢查庫存清單"],
      summary: "系統目前無法進行智慧分析"
    };
  }
}

export async function quickSearchAI(query: string, inventoryData: any) {
  const prompt = `
    用戶正在查詢包材庫存。請根據用戶的問題從數據中提取答案。
    問題：${query}
    數據：${JSON.stringify(inventoryData)}

    請直接回傳简洁的答案文字。
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    return "抱歉，我現在無法回答這個問題。";
  }
}
