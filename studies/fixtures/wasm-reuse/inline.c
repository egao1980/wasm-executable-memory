static inline __attribute__((always_inline)) int clamp(int x) {
  return x < 0 ? 0 : x > 255 ? 255 : x;
}
int invert(int x) { return 255 - clamp(x); }
int double_value(int x) { return 2 * clamp(x); }
int read_pixel(const unsigned char *buf) { return *buf; }
