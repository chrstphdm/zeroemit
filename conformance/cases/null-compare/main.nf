workflow {
    def n = null
    println(n > 10)
    println(n < 10)
    println(n >= 0)
    println(n <= 0)
    println(10 > n)
    println(10 < n)
    println(n > n)
    println(n >= n)
    println(n <=> 5)
    println(5 <=> n)
    println(n <=> n)
    println(n > 'a')
    println('a' > n)
    println(n < [1])
    println([1, 2] > null)
    println(true > null)
    println(n > 1.5)
    def readings = [[tile: 'A01', oil: 42], [tile: 'A02', oil: null], [tile: 'B01', oil: 6]]
    readings.each { r -> println("${r.tile}: ${r.oil > 10 ? 'polluted' : 'ok'}") }
}
