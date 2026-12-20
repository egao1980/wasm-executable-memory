(module
  (import "env" "memory" (memory 1))
  (func (param i32) (param i32) (param i32) (result i32)
    local.get 0
    i32.const -24116
    i32.mul
    local.get 1
    i32.const 28800
    i32.mul
    i32.add
    local.get 2
    i32.const -4684
    i32.mul
    i32.add
  )
  (func (param i32) (param i32) (param i32) (result i32)
    local.get 0
    i32.const -9719
    i32.mul
    local.get 1
    i32.const -19081
    i32.mul
    i32.add
    local.get 2
    i32.const 28800
    i32.mul
    i32.add
  )
  (func (param i32) (param i32) (param i32) (result i32)
    local.get 0
    i32.const 16839
    i32.mul
    local.get 1
    i32.const 33059
    i32.mul
    i32.add
    local.get 2
    i32.const 6420
    i32.mul
    i32.add
  )
  (func (param i32) (param i32) (param i32) (result i32) (local i32) (local i32) (local i32) (local i32) (local i64) (local i64)
    local.get 0
    i64.extend_i32_u
    local.get 2
    i64.extend_i32_u
    i64.const 3
    i64.mul
    i64.add
    local.set 7
    local.get 1
    i64.extend_i32_u
    local.get 2
    i64.extend_i32_u
    i64.const 3
    i64.mul
    i64.add
    local.set 8
    local.get 7
    memory.size
    i64.extend_i32_u
    i64.const 16
    i64.shl
    i64.gt_u
    local.get 8
    memory.size
    i64.extend_i32_u
    i64.const 16
    i64.shl
    i64.gt_u
    i32.or
    local.get 7
    local.get 1
    i64.extend_i32_u
    i64.gt_u
    local.get 8
    local.get 0
    i64.extend_i32_u
    i64.gt_u
    i32.and
    i32.or
    if
      i32.const 0
      return
    end
    local.get 2
    i32.eqz
    if
      i32.const 1
      return
    end
    loop
      local.get 0
      local.get 3
      i32.const 3
      i32.mul
      i32.add
      i32.load8_u
      local.set 4
      local.get 0
      local.get 3
      i32.const 3
      i32.mul
      i32.add
      i32.load8_u offset=1
      local.set 5
      local.get 0
      local.get 3
      i32.const 3
      i32.mul
      i32.add
      i32.load8_u offset=2
      local.set 6
      local.get 1
      local.get 2
      i32.const 0
      i32.mul
      i32.add
      local.get 3
      i32.add
      local.get 4
      local.get 5
      local.get 6
      call 2
      i32.const 1081344
      i32.add
      i32.const 16
      i32.shr_s
      i32.store8
      local.get 1
      local.get 2
      i32.const 1
      i32.mul
      i32.add
      local.get 3
      i32.add
      local.get 4
      local.get 5
      local.get 6
      call 1
      i32.const 8421376
      i32.add
      i32.const 16
      i32.shr_s
      i32.store8
      local.get 1
      local.get 2
      i32.const 2
      i32.mul
      i32.add
      local.get 3
      i32.add
      local.get 5
      local.get 4
      local.get 6
      call 0
      i32.const 8421376
      i32.add
      i32.const 16
      i32.shr_s
      i32.store8
      local.get 3
      i32.const 1
      i32.add
      local.tee 3
      local.get 2
      i32.lt_u
      br_if 0
    end
    i32.const 1
  )
  (export "run" (func 3))
)
