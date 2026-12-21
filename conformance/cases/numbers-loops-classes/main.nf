def opts(Map o) {
    return "oil=${o.oil} gas=${o.gas}"
}

workflow {
    3.times { i -> println("t${i}") }
    1.upto(3) { i -> println("up${i}") }
    3.downto(1) { i -> println("down${i}") }
    1.step(7, 3) { i -> println("step${i}") }
    10.step(4, -3) { i -> println("back${i}") }
    println(3.compareTo(5))
    println(5.compareTo(5))
    println(7.compareTo(2))

    println(['a', 'bb', 'cc', 'd'].countBy { s -> s.size() })
    println([4, 8, 15, 8].findIndexOf { n -> n == 8 })
    println([4, 8, 15, 8].findLastIndexOf { n -> n == 8 })
    println([4, 8].findIndexOf { n -> n > 50 })

    println([a: 1, b: 2, c: 3] - [b: 2])
    println([a: 1, b: 2] - [a: 9])
    println('hello world' - 'o')
    println('abc' - 'z')
    println(true ^ false)
    println(true ^ true)

    println(opts(oil: 3, gas: 4))

    println(5.class.simpleName)
    println(2.5.getClass().name)
    println(true.class)
    println([1].class.simpleName)
    println(String.valueOf(42))
    println(String.format('%05d|%s', 42, 'x'))
    println(Integer.parseInt('-12') + 1)
    println(Integer.valueOf('7') + 1)
    println(Integer.parseInt('-2147483648'))
    println(Integer.valueOf('-2147483648'))
    println(Integer.parseInt('2147483647'))
}
