import Image from "next/image";
import Link from "next/link";

// Type definitions for better type safety
interface Product {
  title: string;
  handle: string;
  availableForSale: boolean;
  onlineStoreUrl: string | null;
  priceRange: {
    minVariantPrice: {
      amount: string;
      currencyCode: string;
    };
  };
  images: {
    nodes: Array<{
      url: string;
    }>;
  };
  variants: {
    nodes: Array<{
      id: string;
    }>;
  };
}

function shopifyProductUrl(product: Product): string | null {
  if (!product.onlineStoreUrl) return null;

  const variantId = product.variants.nodes[0]?.id.split("/").pop();
  return variantId
    ? `${product.onlineStoreUrl}?variant=${variantId}`
    : product.onlineStoreUrl;
}

interface GraphQLResponse {
  data?: {
    products?: {
      nodes: Product[];
    };
  };
}

// Helper to format prices like "18.000 ISK" instead of "18000.0 ISK"
function formatPrice(amount: string, currencyCode: string): string {
  const value = parseFloat(amount);
  if (isNaN(value)) return `${amount} ${currencyCode}`;

  const hasCents = !Number.isInteger(value);

  const formattedNumber = new Intl.NumberFormat("de-DE", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(value);

  return `${formattedNumber} ${currencyCode}`;
}

// Force dynamic rendering to avoid build-time errors
export const dynamic = 'force-dynamic';

export default async function Home() {
  // STEP 1: Security check - make sure we have the required environment variables
  if (!process.env.SHOPIFY_STORE_DOMAIN || !process.env.SHOPIFY_STOREFRONT_TOKEN) {
    throw new Error('Missing required Shopify environment variables');
  }

  // STEP 2: Make the GraphQL request to Shopify
  const res = await fetch(
    // Build URL from environment variable (e.g., "https://my-store.myshopify.com/api/2024-07/graphql.json")
    `https://${process.env.SHOPIFY_STORE_DOMAIN}/api/2024-07/graphql.json`,
    {
      // GraphQL always uses POST method (even for reading data)
      method: "POST",
      headers: {
        // Tell server we're sending JSON data
        "Content-Type": "application/json",
        // Authenticate with Shopify using our secret token
        "X-Shopify-Storefront-Access-Token": process.env.SHOPIFY_STOREFRONT_TOKEN,
      },
      // Published Online Store products, with the Shopify URL and first variant
      body: JSON.stringify({
        query: `{ products(first: 50) { nodes { title handle availableForSale onlineStoreUrl priceRange { minVariantPrice { amount currencyCode } } images(first:1){nodes{url}} variants(first:1){nodes{id}} } } }`,
      }),
      // Next.js caching - revalidate every 10 seconds for fresh data
      next: { revalidate: 10 },
      // Security timeout - kill request if it takes longer than 10 seconds
      signal: AbortSignal.timeout(10000),
    }
  );

  // STEP 3: Check if the request was successful
  if (!res.ok) {
    // Don't expose full error details to avoid leaking sensitive info
    throw new Error(`Failed to fetch products: ${res.status}`);
  }
  
  // STEP 4: Parse the JSON response into JavaScript objects
  const data: GraphQLResponse = await res.json();
  
  // STEP 5: Extract products safely - use empty array if data is missing
  // The ?. operator prevents crashes if any part of the nested structure is undefined
  const products: Product[] = (data?.data?.products?.nodes ?? [])
    .filter((product) => Boolean(product.onlineStoreUrl))
    .sort((a, b) => Number(b.availableForSale) - Number(a.availableForSale));

  return (
    <div className="h-screen bg-white relative overflow-hidden">
      <div
        className="absolute"
        style={{
          top: '120px',
          left: '5vw',
          width: '90vw',
          height: '75vh',
          pointerEvents: 'none',
          zIndex: 20,
        }}
      >
        {/* THEO IKE Logo - Top Left */}
        <div className="absolute -left-2 md:-left-4 top-[-78px] md:top-[-82px]">
          <img
            src="/THEO IKE NORTH LABEL copy.png"
            alt="THEO IKE"
            className="w-20 md:w-30 lg:w-28 h-auto"
          />
        </div>
      </div>
      
      {/* Shadow Ellipses - Under clothes */}
      <div
        className="absolute"
        style={{
          top: '115px',
          left: '4vw',
          width: '90vw',
          height: '75vh',
          zIndex: 8
        }}
      >
        {/* Top Left Shadow */}
        <Image
          src="/Ellipse 12.png"
          alt=""
          width={800}
          height={400}
          className="absolute opacity-100"
          style={{ 
            top: '10px', 
            left: '10px', 
            width: '60vw', 
            height: '50vh',
            filter: 'brightness(0.85)'
          }}
        />
        {/* Bottom Right Shadow */}
        <Image
          src="/Ellipse 12.png"
          alt=""
          width={800}
          height={400}
          className="absolute opacity-100"
          style={{ 
            bottom: '-55px', 
            right: '10px', 
            width: '60vw', 
            height: '50vh',
            filter: 'brightness(0.85)'
          }}
        />
      </div>

      <div
        className="absolute"
        style={{
          top: '15px',
          left: 0,
          width: '100vw',
          height: '40px',
          zIndex: 15,
          borderBottom: '1px solid black',
        }}
        >
        <div className="flex justify-end items-center h-full gap-6 pr-10 font-amaranth font-bold">
          <Link
            href="/archive"
            className="text-black text-md md:text-lg hover:underline cursor-pointer"
          >
            ARCHIVE
          </Link>
          <Link
            href="/about"
            className="text-black text-md md:text-lg hover:underline cursor-pointer"
          >
            ABOUT
          </Link>
          <p className="text-black text-md md:text-lg underline underline-offset-4 cursor-default">SHOP</p>
        </div>
      </div>

      {/* White cover above top border to clip overflowing content */}
      <div
        className="absolute"
        style={{
          top: 0,
          left: 0,
          width: '100vw',
          height: '55px',
          backgroundColor: 'white',
          zIndex: 14,
        }}
      />

      {/* White cover below bottom border to clip overflowing content */}
      <div
        className="absolute"
        style={{
          top: 'calc(135px + 75vh + 40px)',
          left: 0,
          width: '100vw',
          bottom: 0,
          backgroundColor: 'white',
          borderTop: '1px solid black',
          zIndex: 15,
        }}
      />

      {/* Light grid background spanning between top and bottom borders */}
      <div
        className="absolute"
        style={{
          top: '55px', // just under the top border
          left: 0,
          width: '100vw',
          height: 'calc(135px + 75vh + 40px - 55px)', // down to top of bottom border
          zIndex: 5,
          backgroundPosition: 'bottom left',
          backgroundImage: `
            repeating-linear-gradient(
              180deg,
              transparent 0 calc(80px - 1px),
              #F0F0F0 calc(80px - 1px) 80px
            ),
            repeating-linear-gradient(
              90deg,
              transparent 0 calc(80px - 1px),
              #F0F0F0 calc(80px - 1px) 80px
            )
          `,
        }}
      />

      {/* Products Grid - Same size as background grid */}
      <div
        className="absolute"
        style={{
          top: '55px',
          left: '5vw',
          width: '90vw',
          height: 'calc(135px + 75vh + 40px - 55px)',
          zIndex: 10
        }}
      >
        <div className="h-full flex flex-col justify-start items-start overflow-y-auto overflow-x-hidden scrollbar-hide touch-scroll pb-24">
          {/* 3 columns from lg up; images stay within their cell so they cannot overlap */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 w-full p-4">
            {products.map((p: Product) => {
              const productUrl = shopifyProductUrl(p);
              if (!productUrl) return null;

              return (
              <div key={p.handle} className="flex flex-col items-center p-2 min-w-0">
                {/* Product Image with Hover Price Overlay - Clickable */}
                <a
                  href={productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative mb-3 group block w-full max-w-[22rem] lg:max-w-80"
                >
                  {p.images.nodes[0] ? (
                    <img
                      src={p.images.nodes[0].url}
                      alt={p.title}
                      className={`w-full h-auto object-cover lg:aspect-square ${
                        p.availableForSale ? "" : "opacity-50"
                      }`}
                    />
                  ) : (
                    <div className={`w-full aspect-square max-w-52 lg:max-w-64 bg-gray-200 flex items-center justify-center text-gray-400 text-xs ${
                      p.availableForSale ? "" : "opacity-50"
                    }`}>
                      No Image
                    </div>
                  )}

                  {p.availableForSale ? (
                    <>
                      {/* Price overlay on desktop hover */}
                      <div className="absolute inset-0 hidden lg:flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        <span className="text-white text-shadow-[0_0_1px_#000,0_0_1px_#000,0_0_1px_#000,0_0_1px_#000] font-bold text-4xl lg:text-5xl bg-opacity-80 px-4 py-2">
                          {formatPrice(
                            p.priceRange.minVariantPrice.amount,
                            p.priceRange.minVariantPrice.currencyCode
                          )}
                        </span>
                      </div>

                      {/* Mobile: always show price because hover is unavailable */}
                      <div className="absolute inset-0 flex lg:hidden items-center justify-center">
                        <span className="text-white text-shadow-[0_0_1px_#000,0_0_1px_#000,0_0_1px_#000,0_0_1px_#000] font-bold text-3xl px-4 py-2">
                          {formatPrice(
                            p.priceRange.minVariantPrice.amount,
                            p.priceRange.minVariantPrice.currencyCode
                          )}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-white text-shadow-[0_0_1px_#000,0_0_1px_#000,0_0_1px_#000,0_0_1px_#000] font-bold text-3xl lg:text-5xl px-4 py-2">
                        SOLD OUT
                      </span>
                    </div>
                  )}
                </a>
              </div>
              );
            })}
          </div>

          {/* Terms + copyright as part of scroll content */}
          <div className="w-full pt-6 pb-8">
            <div className="px-4 font-amaranth font-bold text-black text-sm md:text-base leading-snug">
              <div className="flex flex-col md:flex-row md:items-center gap-2">
                <Link href="/terms-and-conditions" className="hover:underline cursor-pointer">
                  Terms and conditions
                </Link>
                <span>©2026 Theo Ike. All Rights Reserved. Powered by WFH Studio</span>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
