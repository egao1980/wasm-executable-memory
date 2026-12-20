(module
  (import "env" "memory" (memory 6))
  (import "spec" "map3_planar_v1" (func (param i32) (param i32) (param i32) (result i32 i32 i32)))
  (import "app" "run" (func (param i32) (param i32) (param i32) (result i32)))
  (func (result i32) (local i32) (local i32) (local i32) (local i32) (local i32)
    loop
      i32.const 0
      local.set 1
      loop
        local.get 1
        i32.const 3
        i32.mul
        local.get 0
        i32.store8
        local.get 1
        i32.const 3
        i32.mul
        local.get 1
        i32.const 8
        i32.shr_u
        i32.store8 offset=1
        local.get 1
        i32.const 3
        i32.mul
        local.get 1
        i32.store8 offset=2
        local.get 1
        i32.const 1
        i32.add
        local.tee 1
        i32.const 65536
        i32.lt_u
        br_if 0
      end
      i32.const 0
      i32.const 196608
      i32.const 65536
      call 1
      i32.const 1
      i32.ne
      if
        i32.const -2
        return
      end
      i32.const 0
      local.set 1
      loop
        local.get 0
        local.get 1
        i32.const 8
        i32.shr_u
        local.get 1
        i32.const 255
        i32.and
        call 0
        local.set 4
        local.set 3
        local.set 2
        local.get 1
        i32.const 196608
        i32.add
        i32.load8_u
        local.get 2
        i32.ne
        if
          local.get 0
          i32.const 16
          i32.shl
          local.get 1
          i32.or
          return
        end
        local.get 1
        i32.const 262144
        i32.add
        i32.load8_u
        local.get 3
        i32.ne
        if
          local.get 0
          i32.const 16
          i32.shl
          local.get 1
          i32.or
          return
        end
        local.get 1
        i32.const 327680
        i32.add
        i32.load8_u
        local.get 4
        i32.ne
        if
          local.get 0
          i32.const 16
          i32.shl
          local.get 1
          i32.or
          return
        end
        local.get 1
        i32.const 1
        i32.add
        local.tee 1
        i32.const 65536
        i32.lt_u
        br_if 0
      end
      local.get 0
      i32.const 1
      i32.add
      local.tee 0
      i32.const 256
      i32.lt_u
      br_if 0
    end
    i32.const -1
  )
  (export "check" (func 2))
)
