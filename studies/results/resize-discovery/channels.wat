(module
  (type (func (param f32) (result i32)))
  (type (func (param i32) (result f32)))
  (func (type 0) (param f32) (result i32) (local i32)
    i32.const 255
    block (result i32)
      f32.const 0x1.fep+7
      f32.const 0x0p+0
      local.get 0
      f32.const 0x1.fep+7
      f32.mul
      local.tee 0
      local.get 0
      f32.const 0x0p+0
      f32.lt
      select
      local.tee 0
      local.get 0
      f32.const 0x1.fep+7
      f32.gt
      select
      local.tee 0
      f32.const 0x1p+32
      f32.lt
      local.get 0
      f32.const 0x0p+0
      f32.ge
      local.tee 1
      i32.and
      if
        local.get 0
        i32.trunc_f32_u
        br 1
      end
      i32.const 0
    end
    i32.const 0
    local.get 1
    select
    local.get 0
    f32.const 0x1.fep+7
    f32.gt
    select
  )
  (func (type 1) (param i32) (result f32)
    local.get 0
    i32.const 255
    i32.and
    f32.convert_i32_u
    f32.const 0x1.fep+7
    f32.div
  )
  (export "unit_to_byte" (func 0))
  (export "low_byte_to_unit" (func 1))
)
