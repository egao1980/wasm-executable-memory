(module
  (func (param i32) (param i32) (result i32)
    local.get 0
    local.get 1
    local.get 0
    local.get 1
    i32.lt_s
    select
  )
  (func (param i32) (param i32) (result i32)
    local.get 0
    local.get 1
    local.get 0
    local.get 1
    i32.gt_s
    select
  )
  (func (param i32) (param i32) (result i32)
    i32.const 255
    i32.const 0
    local.get 0
    local.get 1
    i32.const 2
    i32.mul
    i32.add
    i32.const -255
    i32.add
    call 1
    call 0
  )
  (func (param i32) (param i32) (result i32)
    i32.const 0
    local.get 0
    local.get 1
    i32.const 2
    i32.mul
    i32.add
    i32.const -255
    i32.add
    call 1
  )
  (func (param i32) (param i32) (result i32)
    local.get 0
    local.get 1
    i32.const 2
    i32.mul
    i32.add
    i32.const -255
    i32.add
  )
  (func (param i32) (param i32) (result i32)
    local.get 0
    local.get 1
    i32.const 2
    i32.mul
    i32.add
  )
  (func (param i32) (param i32) (result i32)
    local.get 0
    i32.const 1
    i32.shr_u
    local.get 1
    i32.const 2
    i32.shr_u
    call 0
  )
  (func (param i32) (param i32) (result i32)
    i32.const 0
    i32.const 1
    i32.const -1
    local.get 1
    i32.const 10
    i32.eq
    select
    local.get 0
    i32.const 10
    i32.eq
    select
  )
  (func (param i32) (param i32) (result i32)
    i32.const 1
    i32.const -1
    local.get 1
    i32.const 10
    i32.eq
    select
  )
  (func (param i32) (param i32) (result i32)
    local.get 0
    i32.const 32
    i32.sub
    local.get 0
    local.get 0
    i32.const 96
    i32.gt_s
    local.get 0
    i32.const 123
    i32.lt_s
    i32.and
    select
    local.get 1
    i32.const 32
    i32.sub
    local.get 1
    local.get 1
    i32.const 96
    i32.gt_s
    local.get 1
    i32.const 123
    i32.lt_s
    i32.and
    select
    i32.eq
  )
  (func (param i32) (param i32) (result i32)
    local.get 0
    i32.const 32
    i32.sub
    local.get 0
    local.get 0
    i32.const 96
    i32.gt_s
    local.get 0
    i32.const 123
    i32.lt_s
    i32.and
    select
  )
  (func (param i32) (param i32) (result i32)
    local.get 0
    i32.const 96
    i32.gt_s
    local.get 0
    i32.const 123
    i32.lt_s
    i32.and
  )
  (func (param i32) (param i32) (result i32)
    local.get 1
    i32.const 32
    i32.sub
    local.get 1
    local.get 1
    i32.const 96
    i32.gt_s
    local.get 1
    i32.const 123
    i32.lt_s
    i32.and
    select
  )
  (func (param i32) (param i32) (result i32)
    local.get 1
    i32.const 96
    i32.gt_s
    local.get 1
    i32.const 123
    i32.lt_s
    i32.and
  )
  (func (param i32) (param i32) (result i32)
    i32.const 192
    i32.const 0
    local.get 0
    i32.sub
    i32.add
    i32.const 0
    local.get 0
    i32.const 104
    i32.sub
    call 1
    i32.add
    i32.const 0
    local.get 0
    i32.const 136
    i32.sub
    call 1
    i32.add
    i32.const 192
    i32.const 0
    local.get 1
    i32.sub
    i32.add
    i32.const 0
    local.get 1
    i32.const 88
    i32.sub
    call 1
    i32.add
    i32.const 0
    local.get 1
    i32.const 104
    i32.sub
    call 1
    i32.add
    i32.add
    i32.const 192
    i32.sub
  )
  (func (param i32) (param i32) (result i32)
    i32.const 192
    i32.const 0
    local.get 0
    i32.sub
    i32.add
    i32.const 0
    local.get 0
    i32.const 104
    i32.sub
    call 1
    i32.add
    i32.const 0
    local.get 0
    i32.const 136
    i32.sub
    call 1
    i32.add
    i32.const 192
    i32.const 0
    local.get 1
    i32.sub
    i32.add
    i32.const 0
    local.get 1
    i32.const 88
    i32.sub
    call 1
    i32.add
    i32.const 0
    local.get 1
    i32.const 104
    i32.sub
    call 1
    i32.add
    i32.add
  )
  (func (param i32) (param i32) (result i32)
    i32.const 192
    i32.const 0
    local.get 0
    i32.sub
    i32.add
    i32.const 0
    local.get 0
    i32.const 104
    i32.sub
    call 1
    i32.add
    i32.const 0
    local.get 0
    i32.const 136
    i32.sub
    call 1
    i32.add
  )
  (func (param i32) (param i32) (result i32)
    i32.const 192
    i32.const 0
    local.get 0
    i32.sub
    i32.add
    i32.const 0
    local.get 0
    i32.const 104
    i32.sub
    call 1
    i32.add
  )
  (func (param i32) (param i32) (result i32)
    i32.const 192
    i32.const 0
    local.get 0
    i32.sub
    i32.add
  )
  (func (param i32) (param i32) (result i32)
    i32.const 0
    local.get 0
    i32.const 104
    i32.sub
    call 1
  )
  (func (param i32) (param i32) (result i32)
    i32.const 0
    local.get 0
    i32.const 136
    i32.sub
    call 1
  )
  (func (param i32) (param i32) (result i32)
    i32.const 192
    i32.const 0
    local.get 1
    i32.sub
    i32.add
    i32.const 0
    local.get 1
    i32.const 88
    i32.sub
    call 1
    i32.add
    i32.const 0
    local.get 1
    i32.const 104
    i32.sub
    call 1
    i32.add
  )
  (func (param i32) (param i32) (result i32)
    i32.const 192
    i32.const 0
    local.get 1
    i32.sub
    i32.add
    i32.const 0
    local.get 1
    i32.const 88
    i32.sub
    call 1
    i32.add
  )
  (func (param i32) (param i32) (result i32)
    i32.const 192
    i32.const 0
    local.get 1
    i32.sub
    i32.add
  )
  (func (param i32) (param i32) (result i32)
    i32.const 0
    local.get 1
    i32.const 88
    i32.sub
    call 1
  )
  (func (param i32) (param i32) (result i32)
    i32.const 0
    local.get 1
    i32.const 104
    i32.sub
    call 1
  )
  (func (param i32) (param i32) (result i32)
    local.get 0
    i32.const 15
    i32.and
    local.get 0
    i32.const 240
    i32.and
    i32.const 4
    i32.shl
    i32.or
    local.get 1
    i32.const 15
    i32.and
    i32.const 4
    i32.shl
    local.get 1
    i32.const 240
    i32.and
    i32.const 8
    i32.shl
    i32.or
    i32.or
  )
  (func (param i32) (param i32) (result i32)
    local.get 0
    i32.const 15
    i32.and
    local.get 0
    i32.const 240
    i32.and
    i32.const 4
    i32.shl
    i32.or
  )
  (func (param i32) (param i32) (result i32)
    local.get 0
    i32.const 240
    i32.and
    i32.const 4
    i32.shl
  )
  (func (param i32) (param i32) (result i32)
    local.get 1
    i32.const 15
    i32.and
    i32.const 4
    i32.shl
    local.get 1
    i32.const 240
    i32.and
    i32.const 8
    i32.shl
    i32.or
  )
  (func (param i32) (param i32) (result i32)
    local.get 1
    i32.const 15
    i32.and
    i32.const 4
    i32.shl
  )
  (func (param i32) (param i32) (result i32)
    local.get 1
    i32.const 240
    i32.and
    i32.const 8
    i32.shl
  )
  (func (param i32) (param i32) (result i32)
    i32.const 1
    i32.const 0
    local.get 1
    local.get 0
    i32.sub
    i32.const 0
    i32.gt_s
    local.get 1
    local.get 0
    i32.sub
    i32.const 8
    i32.lt_s
    i32.and
    select
  )
  (func (param i32) (param i32) (result i32)
    local.get 1
    local.get 0
    i32.sub
    i32.const 0
    i32.gt_s
    local.get 1
    local.get 0
    i32.sub
    i32.const 8
    i32.lt_s
    i32.and
  )
  (func (param i32) (param i32) (result i32)
    local.get 1
    local.get 0
    i32.sub
    i32.const 0
    i32.gt_s
  )
  (func (param i32) (param i32) (result i32)
    local.get 1
    local.get 0
    i32.sub
    i32.const 8
    i32.lt_s
  )
  (func (param i32) (param i32) (result i32)
    i32.const 0
    i32.const 21
    i32.const 0
    local.get 1
    i32.const 19
    i32.sub
    call 1
    i32.add
    i32.const 0
    i32.const 0
    local.get 1
    i32.const 28
    i32.sub
    call 1
    i32.sub
    i32.add
    i32.const 0
    local.get 0
    i32.sub
    i32.add
    call 1
  )
  (func (param i32) (param i32) (result i32)
    i32.const 21
    i32.const 0
    local.get 1
    i32.const 19
    i32.sub
    call 1
    i32.add
    i32.const 0
    i32.const 0
    local.get 1
    i32.const 28
    i32.sub
    call 1
    i32.sub
    i32.add
    i32.const 0
    local.get 0
    i32.sub
    i32.add
  )
  (func (param i32) (param i32) (result i32)
    i32.const 21
    i32.const 0
    local.get 1
    i32.const 19
    i32.sub
    call 1
    i32.add
    i32.const 0
    i32.const 0
    local.get 1
    i32.const 28
    i32.sub
    call 1
    i32.sub
    i32.add
  )
  (func (param i32) (param i32) (result i32)
    i32.const 21
    i32.const 0
    local.get 1
    i32.const 19
    i32.sub
    call 1
    i32.add
  )
  (func (param i32) (param i32) (result i32)
    i32.const 0
    local.get 1
    i32.const 19
    i32.sub
    call 1
  )
  (func (param i32) (param i32) (result i32)
    i32.const 0
    i32.const 0
    local.get 1
    i32.const 28
    i32.sub
    call 1
    i32.sub
  )
  (func (param i32) (param i32) (result i32)
    i32.const 0
    local.get 1
    i32.const 28
    i32.sub
    call 1
  )
  (func (param i32) (param i32) (result i32)
    local.get 1
    i32.const 37
    i32.eq
    if
      local.get 0
      i32.const 15
      i32.and
      local.get 0
      i32.const 240
      i32.and
      i32.const 4
      i32.shl
      i32.or
      i32.const 8272
      i32.or
      return
    end
    local.get 0
    local.get 1
    call 26
  )
  (export "t04" (func 2))
  (export "k1" (func 3))
  (export "k2" (func 4))
  (export "k3" (func 5))
  (export "t09" (func 6))
  (export "t14" (func 7))
  (export "k4" (func 8))
  (export "t15" (func 9))
  (export "k5" (func 10))
  (export "k6" (func 11))
  (export "k7" (func 12))
  (export "k8" (func 13))
  (export "t19" (func 14))
  (export "k9" (func 15))
  (export "k10" (func 16))
  (export "k11" (func 17))
  (export "k12" (func 18))
  (export "k13" (func 19))
  (export "k14" (func 20))
  (export "k15" (func 21))
  (export "k16" (func 22))
  (export "k17" (func 23))
  (export "k18" (func 24))
  (export "k19" (func 25))
  (export "k20" (func 27))
  (export "k21" (func 28))
  (export "k22" (func 29))
  (export "k23" (func 30))
  (export "k24" (func 31))
  (export "t24" (func 32))
  (export "k25" (func 33))
  (export "k26" (func 34))
  (export "k27" (func 35))
  (export "t25" (func 36))
  (export "k28" (func 37))
  (export "k29" (func 38))
  (export "k30" (func 39))
  (export "k31" (func 40))
  (export "k32" (func 41))
  (export "k33" (func 42))
  (export "t20" (func 43))
  (export "fallback" (func 26))
)
