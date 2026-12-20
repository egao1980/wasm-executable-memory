(module
  (type (func (param i32) (result i32)))
  (func (type 0) (param i32) (result i32)
    (select
      (local.tee 0
        (select
          (local.get 0)
          (i32.const 0)
          (i32.gt_s
            (local.get 0)
            (i32.const 0)
          )
        )
      )
      (i32.const 255)
      (i32.lt_s
        (local.get 0)
        (i32.const 255)
      )
    )
  )
  (export "clamp8" (func 0))
)
