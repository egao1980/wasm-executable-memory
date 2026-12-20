typedef unsigned char uint8_t; typedef unsigned short uint16_t; typedef unsigned int uint32_t;
typedef uint8_t B; typedef uint16_t H; typedef uint32_t U;
int p000(B *X, B *Y, int N) {
const B *src=X; B *dst=Y; int src_size=N*4;

    int i, num_pixels = src_size >> 2;

    for (i = 0; i < num_pixels; i++) {
#if HAVE_BIGENDIAN
        /* RGB32 (= A,B,G,R) -> BGR24 (= B,G,R) */
        dst[3 * i + 0] = src[4 * i + 1];
        dst[3 * i + 1] = src[4 * i + 2];
        dst[3 * i + 2] = src[4 * i + 3];
#else
        dst[3 * i + 0] = src[4 * i + 2];
        dst[3 * i + 1] = src[4 * i + 1];
        dst[3 * i + 2] = src[4 * i + 0];
#endif
    }

return 0;
}
int p001(B *X, B *Y, int N) {
const B *src=X; B *dst=Y; int src_size=N*3;

    int i;

    for (i = 0; 3 * i < src_size; i++) {
#if HAVE_BIGENDIAN
        /* RGB24 (= R, G, B) -> BGR32 (= A, R, G, B) */
        dst[4 * i + 0] = 255;
        dst[4 * i + 1] = src[3 * i + 0];
        dst[4 * i + 2] = src[3 * i + 1];
        dst[4 * i + 3] = src[3 * i + 2];
#else
        dst[4 * i + 0] = src[3 * i + 2];
        dst[4 * i + 1] = src[3 * i + 1];
        dst[4 * i + 2] = src[3 * i + 0];
        dst[4 * i + 3] = 255;
#endif
    }

return 0;
}
int p002(B *X, B *Y, int N) {
const B *src=X; B *dst=Y; int src_size=N*2;

    uint8_t *d          = dst;
    const uint16_t *s   = (const uint16_t *)src;
    const uint16_t *end = s + src_size / 2;

    while (s < end) {
        register uint16_t bgr = *s++;
#if HAVE_BIGENDIAN
        *d++ = 255;
        *d++ = ((bgr&0x001F)<<3) | ((bgr&0x001F)>> 2);
        *d++ = ((bgr&0x07E0)>>3) | ((bgr&0x07E0)>> 9);
        *d++ = ((bgr&0xF800)>>8) | ((bgr&0xF800)>>13);
#else
        *d++ = ((bgr&0xF800)>>8) | ((bgr&0xF800)>>13);
        *d++ = ((bgr&0x07E0)>>3) | ((bgr&0x07E0)>> 9);
        *d++ = ((bgr&0x001F)<<3) | ((bgr&0x001F)>> 2);
        *d++ = 255;
#endif
    }

return 0;
}
int p003(B *X, B *Y, int N) {
const B *src=X; B *dst=Y; int src_size=N*2;

    uint16_t rgb, r, g, b;
    uint16_t *d         = (uint16_t *)dst;
    const uint16_t *s   = (const uint16_t *)src;
    const uint16_t *end = s + src_size / 2;

    while (s < end) {
        rgb  = *s++;
        r    = rgb & 0xF00;
        g    = rgb & 0x0F0;
        b    = rgb & 0x00F;
        r    = (r << 3) | ((r & 0x800) >> 1);
        g    = (g << 2) | ((g & 0x080) >> 2);
        b    = (b << 1) | ( b          >> 3);
        *d++ = r | g | b;
    }

return 0;
}
int p004(B *X, B *Y, int N) {
const B *src=X; B *dst=Y; int src_size=N*2;

    uint8_t *d          = dst;
    const uint16_t *s   = (const uint16_t *)src;
    const uint16_t *end = s + src_size / 2;

    while (s < end) {
        register uint16_t bgr = *s++;
        *d++ = ((bgr&0xF800)>>8) | ((bgr&0xF800)>>13);
        *d++ = ((bgr&0x07E0)>>3) | ((bgr&0x07E0)>> 9);
        *d++ = ((bgr&0x001F)<<3) | ((bgr&0x001F)>> 2);
    }

return 0;
}
int p005(B *X, B *Y, int N) {
const B *src=X; B *dst=Y; int src_size=N*2;

    int i, num_pixels = src_size >> 1;

    for (i = 0; i < num_pixels; i++) {
        unsigned rgb         = ((const uint16_t *)src)[i];
        ((uint16_t *)dst)[i] = (rgb >> 11) | (rgb & 0x7E0) | (rgb << 11);
    }

return 0;
}
int p006(B *X, B *Y, int N) {
const B *src=X; B *dst=Y; int src_size=N*2;

    int i, num_pixels = src_size >> 1;

    for (i = 0; i < num_pixels; i++) {
        unsigned rgb         = ((const uint16_t *)src)[i];
        ((uint16_t *)dst)[i] = (rgb >> 11) | ((rgb & 0x7C0) >> 1) | ((rgb & 0x1F) << 10);
    }

return 0;
}
int p007(B *X, B *Y, int N) {
const B *src=X; B *dst=Y; int src_size=N*2;

    uint8_t *d          = dst;
    const uint16_t *s   = (const uint16_t *)src;
    const uint16_t *end = s + src_size / 2;

    while (s < end) {
        register uint16_t bgr = *s++;
#if HAVE_BIGENDIAN
        *d++ = 255;
        *d++ = ((bgr&0x001F)<<3) | ((bgr&0x001F)>> 2);
        *d++ = ((bgr&0x03E0)>>2) | ((bgr&0x03E0)>> 7);
        *d++ = ((bgr&0x7C00)>>7) | ((bgr&0x7C00)>>12);
#else
        *d++ = ((bgr&0x7C00)>>7) | ((bgr&0x7C00)>>12);
        *d++ = ((bgr&0x03E0)>>2) | ((bgr&0x03E0)>> 7);
        *d++ = ((bgr&0x001F)<<3) | ((bgr&0x001F)>> 2);
        *d++ = 255;
#endif
    }

return 0;
}
int p008(B *X, B *Y, int N) {
const B *src=X; B *dst=Y; int src_size=N*2;

    uint8_t *d          = dst;
    const uint16_t *s   = (const uint16_t *)src;
    const uint16_t *end = s + src_size / 2;

    while (s < end) {
        register uint16_t bgr = *s++;
        *d++ = ((bgr&0x7C00)>>7) | ((bgr&0x7C00)>>12);
        *d++ = ((bgr&0x03E0)>>2) | ((bgr&0x03E0)>> 7);
        *d++ = ((bgr&0x001F)<<3) | ((bgr&0x001F)>> 2);
    }

return 0;
}
int p009(B *X, B *Y, int N) {
const B *src=X; B *dst=Y; int src_size=N*2;

    int i, num_pixels = src_size >> 1;

    for (i = 0; i < num_pixels; i++) {
        unsigned rgb         = ((const uint16_t *)src)[i];
        ((uint16_t *)dst)[i] = ((rgb & 0x7C00) >> 10) | ((rgb & 0x3E0) << 1) | (rgb << 11);
    }

return 0;
}
int p010(B *X, B *Y, int N) {
const B *src=X; B *dst=Y; int src_size=N*2;

    int i, num_pixels = src_size >> 1;

    for (i = 0; i < num_pixels; i++) {
        unsigned rgb         = ((const uint16_t *)src)[i];
        unsigned br          = rgb & 0x7C1F;
        ((uint16_t *)dst)[i] = (br >> 10) | (rgb & 0x3E0) | (br << 10);
    }

return 0;
}
int p011(B *X, B *Y, int N) {
const B *src=X; B *dst=Y; int src_size=N*2;

    uint16_t *d = (uint16_t *)dst;
    const uint16_t *s = (const uint16_t *)src;
    int i, num_pixels = src_size >> 1;

    for (i = 0; i < num_pixels; i++) {
        unsigned rgb = s[i];
        d[i]         = (rgb << 8 | rgb & 0xF0 | rgb >> 8) & 0xFFF;
    }

return 0;
}
int p012(B *X, B *Y, int N) {
const B *src=X; B *dst=Y,*dst0=Y,*dst1=Y+N; int count=N;

    dst   +=  count;
    src   +=  count * 2;
    count  = -count;
    while (count < 0) {
        dst[count] = src[2 * count];
        count++;
    }

return 0;
}
int p013(B *X, B *Y, int N) {
const B *src=X; B *dst=Y,*dst0=Y,*dst1=Y+N; int count=N;

    dst0  +=  count;
    dst1  +=  count;
    src   +=  count * 4;
    count  = -count;
    while (count < 0) {
        dst0[count] = src[4 * count + 0];
        dst1[count] = src[4 * count + 2];
        count++;
    }

return 0;
}
int p014(B *X, B *Y, int N) {
const B *src=X; B *dst=Y,*dst0=Y,*dst1=Y+N; int count=N;

    dst0  +=  count;
    dst1  +=  count;
    src   +=  count * 4;
    count  = -count;
    src++;
    while (count < 0) {
        dst0[count] = src[4 * count + 0];
        dst1[count] = src[4 * count + 2];
        count++;
    }

return 0;
}
int p015(B *X, B *Y, int N) {
const B *alpha=X; B *dst=Y; int width=N,height=1,alpha_stride=N,dst_stride=N*4;

  uint32_t alpha_mask = 0xff;
  int i, j;

  for (j = 0; j < height; ++j) {
    for (i = 0; i < width; ++i) {
      const uint32_t alpha_value = alpha[i];
      dst[4 * i] = alpha_value;
      alpha_mask &= alpha_value;
    }
    alpha += alpha_stride;
    dst += dst_stride;
  }

  return (alpha_mask != 0xff);


}
int p016(B *X, B *Y, int N) {
const B *alpha=X; U *dst=(U*)Y; int width=N,height=1,alpha_stride=N,dst_stride=N;

  int i, j;
  for (j = 0; j < height; ++j) {
    for (i = 0; i < width; ++i) {
      dst[i] = alpha[i] << 8;  // leave A/R/B channels zero'd.
    }
    alpha += alpha_stride;
    dst += dst_stride;
  }

return 0;
}
int p017(B *X, B *Y, int N) {
const B *argb=X; B *alpha=Y; int width=N,height=1,argb_stride=4*N,alpha_stride=N;

  uint8_t alpha_mask = 0xff;
  int i, j;

  for (j = 0; j < height; ++j) {
    for (i = 0; i < width; ++i) {
      const uint8_t alpha_value = argb[4 * i];
      alpha[i] = alpha_value;
      alpha_mask &= alpha_value;
    }
    argb += argb_stride;
    alpha += alpha_stride;
  }
  return (alpha_mask == 0xff);


}
int p018(B *X, B *Y, int N) {
const U *argb=(U*)X; B *alpha=Y; int size=N;

  int i;
  for (i = 0; i < size; ++i) alpha[i] = argb[i] >> 8;

return 0;
}
int p019(B *X, B *Y, int N) {
const B *src=X; int length=N;

  while (length-- > 0) if (*src++ != 0xff) return 1;
  return 0;


}
int p020(B *X, B *Y, int N) {
const B *src=X; int length=N;

  int x;
  for (x = 0; length-- > 0; x += 4) if (src[x] != 0xff) return 1;
  return 0;


}
int p021(B *X, B *Y, int N) {
for(int i=0;i<N;i++){ B *p=Y+i*2;

    unsigned char *x = p, t;

    t = x[0];
    x[0] = x[1];
    x[1] = t;

} return 0;
}
int p022(B *X, B *Y, int N) {
for(int i=0;i<N;i++){ B *p=Y+i*4;

    unsigned char *x = p, t;

    t = x[0];
    x[0] = x[3];
    x[3] = t;
    t = x[1];
    x[1] = x[2];
    x[2] = t;

} return 0;
}
int p023(B *X, B *Y, int N) {
for(int i=0;i<N;i++){ B *p=Y+i*8;

    unsigned char *x = p, t;

    t = x[0];
    x[0] = x[7];
    x[7] = t;
    t = x[1];
    x[1] = x[6];
    x[6] = t;
    t = x[2];
    x[2] = x[5];
    x[5] = t;
    t = x[3];
    x[3] = x[4];
    x[4] = t;

} return 0;
}
int p024(B *X, B *Y, int N) {
for(int i=0;i<N;i++)Y[i]=X[i];return 0;
}
int p025(B *X, B *Y, int N) {
for(int i=0;i<N;i++)Y[i]=X[N-1-i];return 0;
}
int p026(B *X, B *Y, int N) {
for(int i=0;i<N;i++){int x=X[i];Y[i]=(x>=65&&x<=90)||(x>=97&&x<=122)?x^32:x;}return 0;
}
int p027(B *X, B *Y, int N) {
for(int i=0;i<N;i++){int x=X[i];Y[i]=(x>=97&&x<=122)?x-32:x;}return 0;
}
int p028(B *X, B *Y, int N) {
for(int i=0;i<N;i++){int x=X[i];Y[i]=(x>=65&&x<=90)?x+32:x;}return 0;
}
int p029(B *X, B *Y, int N) {
int j=0;for(int i=0;i<N;i++)if(X[i]>=48&&X[i]<=57)Y[j++]=X[i];return j;
}
int p030(B *X, B *Y, int N) {
int j=0;for(int i=0;i<N;i++)if(X[i])Y[j++]=X[i];return j;
}
int p031(B *X, B *Y, int N) {
int j=0;for(int i=0;i<N;i++)if(!i||X[i]!=X[i-1])Y[j++]=X[i];return j;
}
int p032(B *X, B *Y, int N) {
int j=0,i=0;while(i<N){int k=i++;while(i<N&&X[i]==X[k])i++;Y[j++]=i-k;Y[j++]=X[k];}return j;
}
int p033(B *X, B *Y, int N) {
int j=0;for(int i=0;i<N;i++){if(X[i]==255||X[i]==0)Y[j++]=255;Y[j++]=X[i];}return j;
}
int p034(B *X, B *Y, int N) {
U a=0;for(int i=0;i<N;i++){a+=X[i];Y[i]=a;}return 0;
}
int p035(B *X, B *Y, int N) {
int a=0;for(int i=0;i<N;i++){Y[i]=X[i]-a;a=X[i];}return 0;
}
int p036(B *X, B *Y, int N) {
for(int i=0;i<N;i++)Y[i]=X[i]-(i>=3?X[i-3]:0);return 0;
}
int p037(B *X, B *Y, int N) {
for(int i=0;i<N;i++)Y[i]=X[i]+(i>=3?Y[i-3]:0);return 0;
}
int p038(B *X, B *Y, int N) {
for(int i=0;i<N;i++)Y[i]=(X[i]+(i?X[i-1]:X[i])+(i+1<N?X[i+1]:X[i]))/3;return 0;
}
int p039(B *X, B *Y, int N) {
for(int i=0;i<N;i++){int a=X[i];if(i&&X[i-1]>a)a=X[i-1];if(i+1<N&&X[i+1]>a)a=X[i+1];Y[i]=a;}return 0;
}
int p040(B *X, B *Y, int N) {
for(int i=0;i<N;i++){int a=X[i];if(i&&X[i-1]<a)a=X[i-1];if(i+1<N&&X[i+1]<a)a=X[i+1];Y[i]=a;}return 0;
}
int p041(B *X, B *Y, int N) {
for(int i=0;i<N;i++)Y[i]=X[i]>=127?255:0;return 0;
}
int p042(B *X, B *Y, int N) {
for(int i=0;i<N;i++)Y[i]=X[i]>=128?255:0;return 0;
}
int p043(B *X, B *Y, int N) {
for(int i=0;i<N;i++)Y[i]=X[i]>=129?255:0;return 0;
}
int p044(B *X, B *Y, int N) {
for(int i=0;i<N;i++)Y[i]=X[i]>235?235:(X[i]<16?16:X[i]);return 0;
}
int p045(B *X, B *Y, int N) {
for(int i=0;i<N;i++){int s=X[i]+Y[i];Y[i]=s>255?255:s;}return 0;
}
int p046(B *X, B *Y, int N) {
for(int i=0;i<N;i++)Y[i]=(X[i]+Y[i]+1)>>1;return 0;
}
int p047(B *X, B *Y, int N) {
for(int i=0;i<N;i++)Y[i]=(X[i]+Y[i])>>1;return 0;
}
int p048(B *X, B *Y, int N) {
for(int i=0;i<N;i++)Y[X[i]>>4]++;return 0;
}
int p049(B *X, B *Y, int N) {
for(int i=0;i<N;i++)Y[X[i]]++;return 0;
}
int p050(B *X, B *Y, int N) {
int best=0;for(int i=1;i<N;i++)if(X[i]>X[best])best=i;return best;
}
int p051(B *X, B *Y, int N) {
int best=0;for(int i=1;i<N;i++)if(X[i]>=X[best])best=i;return best;
}
int p052(B *X, B *Y, int N) {
for(int i=0;i<N;i++)if(!X[i])return i;return -1;
}
int p053(B *X, B *Y, int N) {
for(int i=0;i<N;i++)if(X[i]==32)return i;return -1;
}
int p054(B *X, B *Y, int N) {
for(int i=0;i<N;i++)if(X[i]>=128)return 0;return 1;
}
int p055(B *X, B *Y, int N) {
for(int i=0;i<N;i++)if(X[i]<32||X[i]>=127)return 0;return 1;
}
int p056(B *X, B *Y, int N) {
for(int i=0;i<N;i++){int j=i;while(j>0&&Y[j-1]>X[i]){Y[j]=Y[j-1];j--;}Y[j]=X[i];}return 0;
}
int p057(B *X, B *Y, int N) {
int j=0;for(int i=0;i<N;i++)if(X[i]<128)Y[j++]=X[i];int k=j;for(int i=0;i<N;i++)if(X[i]>=128)Y[j++]=X[i];return k;
}
int p058(B *X, B *Y, int N) {
int j=0;for(int i=0;i<N;i++){if(X[i]==13&&i+1<N&&X[i+1]==10)continue;Y[j++]=X[i];}return j;
}
int p059(B *X, B *Y, int N) {
int j=0;for(int i=0;i<N;i++){int k=0;while(k<j&&Y[k]!=X[i])k++;if(k==j)Y[j++]=X[i];}return j;
}
int p060(B *X, B *Y, int N) {
for(int j=3*N;j-->0;)Y[j]=X[(j/3)*4+2-j%3];return 0;
}
int p061(B *X, B *Y, int N) {
for(int j=N;j-->0;){U x=3*j;((U*)Y)[j]=0xff000000u|((U)X[x]<<16)|((U)X[x+1]<<8)|X[x+2];}return 0;
}
int p062(B *X, B *Y, int N) {
for(int j=N;j-->0;){U x=((H*)X)[j],b=x%32,g=(x/32)%64,r=(x/2048)%32;Y[4*j]=r*8+r/4;Y[4*j+1]=g*4+g/16;Y[4*j+2]=b*8+b/4;Y[4*j+3]=255;}return 0;
}
int p063(B *X, B *Y, int N) {
for(int j=N;j-->0;){U x=((H*)X)[j];((H*)Y)[j]=((x/256%16)*2+x/2048%2)*1024+((x/16%16)*2+x/128%2)*32+(x%16)*2+x/8%2;}return 0;
}
int p064(B *X, B *Y, int N) {
for(int j=N;j-->0;){U x=((H*)X)[j],b=x%32,g=(x/32)%64,r=(x/2048)%32;Y[3*j]=r*8+r/4;Y[3*j+1]=g*4+g/16;Y[3*j+2]=b*8+b/4;}return 0;
}
int p065(B *X, B *Y, int N) {
for(int j=N;j-->0;){U x=((H*)X)[j];((H*)Y)[j]=(x%32)*2048+(x/32%64)*32+x/2048;}return 0;
}
int p066(B *X, B *Y, int N) {
for(int j=N;j-->0;){U x=((H*)X)[j];((H*)Y)[j]=(x%32)*1024+(x/64%32)*32+x/2048;}return 0;
}
int p067(B *X, B *Y, int N) {
for(int j=N;j-->0;){U x=((H*)X)[j],b=x%32,g=(x/32)%32,r=(x/1024)%32;Y[4*j]=r*8+r/4;Y[4*j+1]=g*8+g/4;Y[4*j+2]=b*8+b/4;Y[4*j+3]=255;}return 0;
}
int p068(B *X, B *Y, int N) {
for(int j=N;j-->0;){U x=((H*)X)[j],b=x%32,g=(x/32)%32,r=(x/1024)%32;Y[3*j]=r*8+r/4;Y[3*j+1]=g*8+g/4;Y[3*j+2]=b*8+b/4;}return 0;
}
int p069(B *X, B *Y, int N) {
for(int j=N;j-->0;){U x=((H*)X)[j];((H*)Y)[j]=(x%32)*2048+(x/32%32)*64+x/1024%32;}return 0;
}
int p070(B *X, B *Y, int N) {
for(int j=N;j-->0;){U x=((H*)X)[j];((H*)Y)[j]=(x%32)*1024+(x/32%32)*32+x/1024%32;}return 0;
}
int p071(B *X, B *Y, int N) {
for(int j=N;j-->0;){U x=((H*)X)[j];((H*)Y)[j]=(x%16)*256+((x&240)|(x/256));}return 0;
}
int p072(B *X, B *Y, int N) {
while(N>0){N--;Y[N]=X[2*N];}return 0;
}
int p073(B *X, B *Y, int N) {
for(int j=2*N;j-->0;)Y[j]=X[4*(j%N)+2*(j/N)];return 0;
}
int p074(B *X, B *Y, int N) {
for(int j=2*N;j-->0;)Y[j]=X[4*(j%N)+2*(j/N)+1];return 0;
}
int p075(B *X, B *Y, int N) {
int k=0;for(int j=N;j-->0;){Y[j*4]=X[j];if(X[j]!=255)k++;}return k?1:0;
}
int p076(B *X, B *Y, int N) {
for(int j=4*N;j-->0;)Y[j]=(j%4==1)?X[j/4]:0;return 0;
}
int p077(B *X, B *Y, int N) {
int k=0;for(int j=N;j-->0;){Y[j]=X[4*j];if(Y[j]==255)k++;}return k==N?1:0;
}
int p078(B *X, B *Y, int N) {
while(N>0){N--;Y[N]=X[4*N+1];}return 0;
}
int p079(B *X, B *Y, int N) {
int c=0;for(int j=N;j-->0;)c|=X[j]^255;return c?1:0;
}
int p080(B *X, B *Y, int N) {
int c=0;for(int j=N;j-->0;)c|=X[4*j]^255;return c?1:0;
}
int p081(B *X, B *Y, int N) {
while(N>0){N--;for(int a=0;a<1;a++){int i=N*2+a,j=N*2+1-a;B temp=Y[i];Y[i]=Y[j];Y[j]=temp;}}return 0;
}
int p082(B *X, B *Y, int N) {
while(N>0){N--;for(int a=0;a<2;a++){int i=N*4+a,j=N*4+3-a;B temp=Y[i];Y[i]=Y[j];Y[j]=temp;}}return 0;
}
int p083(B *X, B *Y, int N) {
while(N>0){N--;for(int a=0;a<4;a++){int i=N*8+a,j=N*8+7-a;B temp=Y[i];Y[i]=Y[j];Y[j]=temp;}}return 0;
}
