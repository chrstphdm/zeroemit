workflow {
    def reading = [oil: 42, plastic: 3, metal: 12, acid: 7]
    reading.each { entry -> println("${entry.key}=${entry.value}") }
    reading.each { k, v -> println("${k}:${v}") }
    reading.each { entry -> println(entry) }
    println(reading.each { _k, v -> v })
    println(reading.collect { entry -> entry.value * 2 })
    println(reading.collect { k, v -> "${k}${v}" })
    println(reading.collect { entry -> entry })
    println(reading.findAll { entry -> entry.value > 5 })
    println(reading.findAll { _k, v -> v < 10 })
    println(reading.find { entry -> entry.value > 5 })
    println(reading.find { _k, v -> v > 5 }.key)
    println(reading.find { _k, v -> v > 99 })
    println(reading.any { entry -> entry.value > 40 })
    println(reading.any { _k, v -> v > 99 })
    println(reading.every { entry -> entry.value > 0 })
    println(reading.every { _k, v -> v > 5 })
    println([reading.find { k, _v -> k == 'acid' }])
    println([found: reading.find { k, _v -> k == 'metal' }])
    println(reading.collect { _k, v -> v }.sum())
    println(reading.values().sum())
    def empty = [:]
    println(empty.collect { _k, v -> v })
    println(empty.findAll { _k, _v -> true })
    println(empty.find { _k, _v -> true })
    println(empty.any { _k, _v -> true })
    println(empty.every { _k, _v -> false })
}
