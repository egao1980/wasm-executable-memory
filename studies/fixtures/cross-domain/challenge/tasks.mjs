// Expressions are data only. Each reference calculation takes two unsigned bytes.
export const tasks = [
  {
    id: 't01', domain: 'Raster blending', title: 'Darken blend', split: 'train',
    expr: ['min', 'x', 'y'],
    oracle: (x,y) => x < y ? x : y
  },
  {
    id: 't02', domain: 'Raster blending', title: 'Linear dodge', split: 'train',
    expr: ['min', 255, ['add', 'x', 'y']],
    oracle: (x,y) => y > 255-x ? 255 : x+y
  },
  {
    id: 't03', domain: 'Raster blending', title: 'Rounded multiply blend', split: 'train',
    expr: ['shr', ['mul', 257, ['add', 128, ['mul', 'x', 'y']]], 16],
    oracle: (x,y) => Math.round(x*y/255)
  },
  {
    id: 't04', domain: 'Raster blending', title: 'Linear light', split: 'test',
    expr: ['max', 0, ['min', 255, ['sub', ['add', 'x', ['shl', 'y', 1]], 255]]],
    oracle: (x,y) => {
      const level = x + 2*(y-127.5)
      return level < 0 ? 0 : level > 255 ? 255 : level
    }
  },
  {
    id: 't05', domain: 'Raster blending', title: 'Rounded overlay blend', split: 'test',
    expr: ['if', ['lt', 'x', 128],
      ['shr', ['mul', 514, ['add', 64, ['mul', 'x', 'y']]], 16],
      ['sub', 255, ['shr', ['mul', 514, ['add', 64, ['mul', ['sub', 255, 'x'], ['sub', 255, 'y']]]], 16]]],
    oracle: (x,y) => {
      const base = x/255, top = y/255
      return Math.round(255*(base <= 0.5 ? 2*base*top : 1-2*(1-base)*(1-top)))
    }
  },

  {
    id: 't06', domain: 'Warehouse operations', title: 'Unfilled units', split: 'train',
    expr: ['max', 0, ['sub', 'x', 'y']],
    oracle: (x,y) => x <= y ? 0 : x-y
  },
  {
    id: 't07', domain: 'Warehouse operations', title: 'Totes for mixed loads', split: 'train',
    expr: ['shr', ['add', 15, ['add', ['mul', 3, 'x'], 'y']], 4],
    oracle: (x,y) => Math.ceil((3*x+y)/16)
  },
  {
    id: 't08', domain: 'Warehouse operations', title: 'Tiered picking fee', split: 'train',
    expr: ['add', ['add', 80, ['mul', 30, 'y']], ['add', ['mul', 3, 'x'], ['min', 'x', 20]]],
    oracle: (x,y) => 80 + 30*y + (x <= 20 ? 4*x : 80+3*(x-20))
  },
  {
    id: 't09', domain: 'Warehouse operations', title: 'Complete kits available', split: 'test',
    expr: ['min', ['shr', 'x', 1], ['shr', 'y', 2]],
    oracle: (x,y) => Math.floor((2*x < y ? 2*x : y)/4)
  },
  {
    id: 't10', domain: 'Warehouse operations', title: 'Dispatch with reserve and whole-case partial fills', split: 'test',
    expr: ['if', ['gt', ['add', 'x', 6], 'y'], ['and', ['max', 0, ['sub', 'y', 6]], -8], 'x'],
    oracle: (x,y) => {
      if (y >= x+6) return x
      let sent = 0
      while (y-sent >= 14) sent += 8
      return sent
    }
  },

  {
    id: 't11', domain: 'Text processing', title: 'Recognize CRLF', split: 'train',
    expr: ['and', ['eq', 'x', 13], ['eq', 'y', 10]],
    oracle: (x,y) => Number(String.fromCharCode(x,y) === '\r\n')
  },
  {
    id: 't12', domain: 'Text processing', title: 'Read two decimal digits', split: 'train',
    expr: ['if', ['and', ['gt', ['min', 'x', 'y'], 47], ['lt', ['max', 'x', 'y'], 58]],
      ['sub', ['add', ['mul', 10, 'x'], 'y'], 528], -1],
    oracle: (x,y) => {
      const token = String.fromCharCode(x,y)
      return /^[0-9]{2}$/.test(token) ? Number(token) : -1
    }
  },
  {
    id: 't13', domain: 'Text processing', title: 'Decode one two-byte UTF-8 character', split: 'train',
    expr: ['if', ['and', ['and', ['gt', 'x', 193], ['lt', 'x', 224]], ['eq', ['shr', 'y', 6], 2]],
      ['or', ['shl', ['and', 'x', 31], 6], ['and', 'y', 63]], -1],
    oracle: (x,y) => {
      const decoded = new TextDecoder().decode(Uint8Array.of(x,y))
      return decoded.length === 1 && decoded !== '\ufffd' ? decoded.charCodeAt(0) : -1
    }
  },
  {
    id: 't14', domain: 'Text processing', title: 'Find first line feed', split: 'test',
    expr: ['if', ['eq', 'x', 10], 0, ['if', ['eq', 'y', 10], 1, -1]],
    oracle: (x,y) => [x,y].indexOf(10)
  },
  {
    id: 't15', domain: 'Text processing', title: 'Compare bytes ignoring ASCII case', split: 'test',
    expr: ['or', ['eq', 'x', 'y'], ['and', ['eq', ['xor', 'x', 'y'], 32],
      ['and', ['gt', ['or', 'x', 32], 96], ['lt', ['or', 'x', 32], 123]]]],
    oracle: (x,y) => {
      const fold = c => c < 128 ? String.fromCharCode(c).toLowerCase() : c
      return Number(fold(x) === fold(y))
    }
  },

  {
    id: 't16', domain: 'Grid navigation', title: 'Squared travel distance', split: 'train',
    expr: ['add', ['mul', 'x', 'x'], ['mul', 'y', 'y']],
    oracle: (x,y) => Math.round(Math.hypot(x,y)**2)
  },
  {
    id: 't17', domain: 'Grid navigation', title: 'Shortest signed turn', split: 'train',
    expr: ['sub', ['and', ['add', ['sub', 'y', 'x'], 128], 255], 128],
    oracle: (x,y) => {
      const delta = y-x
      return delta >= 128 ? delta-256 : delta < -128 ? delta+256 : delta
    }
  },
  {
    id: 't18', domain: 'Grid navigation', title: 'Eight-neighbor path cost', split: 'train',
    expr: ['add', ['mul', 10, ['max', 'x', 'y']], ['mul', 4, ['min', 'x', 'y']]],
    oracle: (x,y) => {
      const diagonal = x < y ? x : y
      return 14*diagonal + 10*Math.abs(x-y)
    }
  },
  {
    id: 't19', domain: 'Grid navigation', title: 'Steps to rectangular goal zone', split: 'test',
    expr: ['add', ['max', 0, ['sub', ['abs', ['sub', 'x', 120]], 16]],
                  ['max', 0, ['sub', ['abs', ['sub', 'y', 96]], 8]]],
    oracle: (x,y) => Math.abs(x-Math.max(104,Math.min(x,136))) + Math.abs(y-Math.max(88,Math.min(y,104)))
  },
  {
    id: 't20', domain: 'Grid navigation', title: 'Cell address in tiled map storage', split: 'test',
    expr: ['or', ['or', ['shl', ['and', 'y', 240], 8], ['shl', ['and', 'x', 240], 4]],
                 ['or', ['shl', ['and', 'y', 15], 4], ['and', 'x', 15]]],
    oracle: (x,y) => (Math.floor(y/16)*16 + Math.floor(x/16))*256 + (y%16)*16 + x%16
  },

  {
    id: 't21', domain: 'Scorekeeping', title: 'Home scoring margin', split: 'train',
    expr: ['sub', 'x', 'y'],
    oracle: (x,y) => x + (-y)
  },
  {
    id: 't22', domain: 'Scorekeeping', title: 'League points for home team', split: 'train',
    expr: ['add', ['mul', 3, ['gt', 'x', 'y']], ['eq', 'x', 'y']],
    oracle: (x,y) => x === y ? 1 : x < y ? 0 : 3
  },
  {
    id: 't23', domain: 'Scorekeeping', title: 'Winner of game to eleven', split: 'train',
    expr: ['if', ['and', ['gt', ['max', 'x', 'y'], 10], ['gt', ['abs', ['sub', 'x', 'y']], 1]],
      ['if', ['gt', 'x', 'y'], 1, -1], 0],
    oracle: (x,y) => x >= 11 && x >= y+2 ? 1 : y >= 11 && y >= x+2 ? -1 : 0
  },
  {
    id: 't24', domain: 'Scorekeeping', title: 'Narrow-loss bonus', split: 'test',
    expr: ['and', ['lt', 'x', 'y'], ['lt', ['sub', 'y', 'x'], 8]],
    oracle: (x,y) => Number([1,2,3,4,5,6,7].includes(y-x))
  },
  {
    id: 't25', domain: 'Scorekeeping', title: 'Points remaining to reach capped win threshold', split: 'test',
    expr: ['max', 0, ['sub', ['min', 30, ['max', 21, ['add', 'y', 2]]], 'x']],
    oracle: (x,y) => {
      let n = 0
      while (x+n < 30 && (x+n < 21 || x+n-y < 2)) n++
      return n
    }
  }
]
