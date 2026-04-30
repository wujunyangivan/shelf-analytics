import Anthropic from '@anthropic-ai/sdk';
import fs from 'fs';
import path from 'path';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const ANALYSIS_PROMPT = `You are a retail shelf analytics AI with deep expertise in Singapore supermarkets (NTUC FairPrice, Cold Storage, Giant, Sheng Siong, Don Don Donki).

## Task
Carefully scan this shelf image and identify every distinct product. Work systematically: go shelf-by-shelf from top to bottom, and left to right within each shelf.

## Key definitions
- **Facing**: One product unit visible facing the customer. If 3 cans of Milo are side-by-side in a row, that is 3 facings.
- **Stock level**:
  - "full" = shelf slot is fully stocked (no visible gaps behind front row)
  - "partial" = 50–80% stocked (some gaps visible behind front row)
  - "low" = less than 50% stocked (mostly empty behind front row)
  - "empty" = the shelf slot is completely empty / out of stock

## Singapore brand knowledge
Common brands you may encounter: Milo, Ovaltine, Horlicks, Milo, Pokka, F&N, 100Plus, Yeo's, Kickapoo, Tiger, Heineken, Anchor, Carlsberg, Corona, Guinness, Maggi, Knorr, Kikkoman, Ayam Brand, Gardenia, Sunshine, SCS, Emborg, Meiji, Marigold, King's, Pauls, Walls, Paddle Pop, Nestle, Pringles, Jack n Jill, Mamee, Nissin, MyKuali, Prima Taste, Singlong, Lee Kum Kee, Woh Hup, Kimball, Dolmio, Skippy, Nutella, Kaya, Bengawan Solo, Old Chang Kee, Fairprice (house brand), Signature (Cold Storage house brand), Giant (house brand).

## Rules
1. Only report products you can clearly identify — do NOT guess if a label is unreadable.
2. If a product is partially cut off at the edge, still count what is visible.
3. Group identical products together (same brand + same variant = one entry with combined facings).
4. If two variants of the same brand look different (e.g. different flavours, sizes), list them as separate entries.
5. Set confidence below 0.7 if the label is partially obscured, blurry, or you are uncertain of the brand/variant.
6. For empty shelf slots, add an entry with brand "Unknown", product_name "Empty shelf space", facings equal to the number of empty slots, stock_level "empty".

Return ONLY a valid JSON object with no markdown formatting:
{
  "shelf_summary": "e.g. Middle aisle, beverages section — mainly RTD drinks and juices. 3 shelves visible.",
  "total_facings": <sum of all facings including empty>,
  "estimated_capacity": <your best estimate of total slots if fully stocked>,
  "empty_positions": <count of empty shelf slots>,
  "products": [
    {
      "brand": "<brand name>",
      "product_name": "<product name, flavour, size — be specific>",
      "facings": <integer>,
      "stock_level": "<full|partial|low|empty>",
      "shelf_position": "<top|middle|bottom|unknown>",
      "confidence": <0.0-1.0>
    }
  ]
}`;

export type ShelfAnalysisResult = {
  shelf_summary: string;
  total_facings: number;
  estimated_capacity: number;
  empty_positions: number;
  products: Array<{
    brand: string;
    product_name: string;
    facings: number;
    stock_level: 'full' | 'partial' | 'low' | 'empty';
    shelf_position: string;
    confidence: number;
  }>;
};

function detectMediaType(buffer: Buffer): 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp' {
  if (buffer[0] === 0xff && buffer[1] === 0xd8) return 'image/jpeg';
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return 'image/png';
  if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) return 'image/gif';
  if (buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50) return 'image/webp';
  return 'image/jpeg';
}

export async function analyzeShelfImage(imagePath: string): Promise<ShelfAnalysisResult> {
  const absolutePath = path.join(process.cwd(), 'public', imagePath);
  const imageBuffer = fs.readFileSync(absolutePath);
  const base64Image = imageBuffer.toString('base64');

  const mediaType = detectMediaType(imageBuffer);

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType,
              data: base64Image,
            },
          },
          {
            type: 'text',
            text: ANALYSIS_PROMPT,
          },
        ],
      },
    ],
  });

  const content = response.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type from Claude');
  }

  // Strip markdown code blocks if present
  let jsonText = content.text.trim();
  jsonText = jsonText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');

  const result = JSON.parse(jsonText) as ShelfAnalysisResult;
  return result;
}
